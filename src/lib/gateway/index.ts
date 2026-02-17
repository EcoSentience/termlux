import { get } from 'svelte/store';
import { browser } from '$app/environment';
import { GatewayClient } from './client';
import { connection } from '$lib/stores/connection';
import { sessions, activeSessionKey, type Session } from '$lib/stores/sessions';
import { messagesBySession, isStreaming, streamingContent, type ChatMessage } from '$lib/stores/messages';
import { cronJobs, type CronJob } from '$lib/stores/cron';

const DEBUG = import.meta.env.DEV;

let client: GatewayClient | null = null;
let unsubscribers: Array<() => void> = [];

export function getClient(): GatewayClient | null {
	return client;
}

/**
 * Connect to the gateway via WebSocket.
 * Called after credentials are saved/tested.
 */
export async function connectGateway(): Promise<void> {
	if (!browser) return;

	const conn = get(connection);
	if (!conn.token) return;
	if (conn.gatewayMode === 'direct' && !conn.gatewayUrl) return;

	// Disconnect existing client
	if (client) {
		disconnectGateway();
	}

	client = new GatewayClient({ url: conn.gatewayUrl, token: conn.token, mode: conn.gatewayMode });

	// Listen for chat events (streaming responses)
	const unsubChat = client.on('chat', (payload: unknown) => {
		const data = payload as {
			sessionKey?: string;
			runId?: string;
			state?: 'delta' | 'final' | 'aborted' | 'error';
			message?: { role?: string; content?: string | Array<{ type: string; text?: string }> };
			errorMessage?: string;
		};

		if (!data?.sessionKey) return;

		const content = extractContent(data.message);

		if (data.state === 'delta' && content) {
			isStreaming.set(true);
			streamingContent.set(content);

			// Update the last assistant message — only if content grew (avoid out-of-order shrink)
			messagesBySession.update((map) => {
				const msgs = map.get(data.sessionKey!) || [];
				const lastIdx = msgs.length - 1;
				if (lastIdx >= 0 && msgs[lastIdx].role === 'assistant' && content.length >= (msgs[lastIdx].content?.length || 0)) {
					msgs[lastIdx] = { ...msgs[lastIdx], content };
					map.set(data.sessionKey!, [...msgs]);
				}
				return new Map(map);
			});
		} else if (data.state === 'final') {
			isStreaming.set(false);
			streamingContent.set('');

			// Update the message with final complete content
			if (content) {
				messagesBySession.update((map) => {
					const msgs = map.get(data.sessionKey!) || [];
					const lastIdx = msgs.length - 1;
					if (lastIdx >= 0 && msgs[lastIdx].role === 'assistant') {
						msgs[lastIdx] = { ...msgs[lastIdx], content };
						map.set(data.sessionKey!, [...msgs]);
					}
					return new Map(map);
				});

				sessions.update((s) =>
					s.map((sess) =>
						sess.key === data.sessionKey
							? { ...sess, lastMessage: content.slice(0, 80), lastMessageTime: Date.now() }
							: sess
					)
				);
			}
		} else if (data.state === 'error' || data.state === 'aborted') {
			isStreaming.set(false);
			streamingContent.set('');

			if (data.state === 'error') {
				messagesBySession.update((map) => {
					const msgs = map.get(data.sessionKey!) || [];
					const lastIdx = msgs.length - 1;
					if (lastIdx >= 0 && msgs[lastIdx].role === 'assistant') {
						msgs[lastIdx] = {
							...msgs[lastIdx],
							content: `*Error: ${data.errorMessage || 'Unknown error'}*`
						};
						map.set(data.sessionKey!, [...msgs]);
					}
					return new Map(map);
				});
			}
		}
	});

	// Listen for agent events (session state changes)
	const unsubAgent = client.on('agent', (payload: unknown) => {
		// Agent state updates - could refresh session list
		if (DEBUG) console.log('[Gateway] agent event:', payload);
	});

	unsubscribers = [unsubChat, unsubAgent];

	try {
		await client.connect();
		// Once connected, load initial data
		await loadSessions();
		await loadCronJobs();
	} catch (e) {
		if (DEBUG) console.error('[Gateway] Connection failed:', e);
	}
}

export function disconnectGateway() {
	for (const unsub of unsubscribers) unsub();
	unsubscribers = [];
	client?.disconnect();
	client = null;
}

/**
 * Send a chat message via WebSocket.
 */
export async function sendChatMessage(sessionKey: string, message: string): Promise<string | null> {
	if (!client) return null;

	const idempotencyKey = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

	try {
		await client.request('chat.send', {
			sessionKey,
			message,
			deliver: false,
			idempotencyKey
		});
		return idempotencyKey;
	} catch (e) {
		if (DEBUG) console.error('[Gateway] chat.send error:', e);
		return null;
	}
}

/**
 * Load chat history for a session.
 */
export async function loadChatHistory(sessionKey: string): Promise<ChatMessage[]> {
	if (!client) return [];

	try {
		const result = (await client.request('chat.history', {
			sessionKey,
			limit: 200
		})) as { messages?: Array<{ role: string; content: unknown; timestamp?: number }> };

		return (result.messages || []).map((m, i) => ({
			id: `hist-${sessionKey}-${i}`,
			role: m.role as 'user' | 'assistant' | 'system',
			content: typeof m.content === 'string' ? m.content : extractContent(m),
			timestamp: m.timestamp || Date.now()
		}));
	} catch (e) {
		if (DEBUG) console.error('[Gateway] chat.history error:', e);
		return [];
	}
}

/**
 * Load sessions from gateway.
 */
export async function loadSessions(): Promise<void> {
	if (!client) return;

	try {
		const result = (await client.request('sessions.list', {})) as {
			sessions?: Array<{
				key: string;
				displayName?: string;
				name?: string;
				label?: string;
				lastMessage?: string;
				lastActivity?: number;
				tokenCount?: number;
				model?: string;
				type?: string;
			}>;
		};

		const sessionList: Session[] = (result.sessions || []).map((s) => ({
			key: s.key,
			name: s.displayName || s.label || s.name || s.key.split(':').pop() || 'Unnamed',
			lastMessage: s.lastMessage || '',
			lastMessageTime: s.lastActivity || Date.now(),
			tokenCount: s.tokenCount || 0,
			model: s.model || 'unknown',
			type: s.key.startsWith('cron:') ? 'cron' as const : 'chat' as const,
			active: true
		}));

		sessions.set(sessionList);
	} catch (e) {
		if (DEBUG) console.error('[Gateway] sessions.list error:', e);
	}
}

/**
 * Load cron jobs from gateway.
 */
export async function loadCronJobs(): Promise<void> {
	if (!client) return;

	try {
		const result = (await client.request('cron.list', { includeDisabled: true })) as {
			jobs?: Array<{
				id: string;
				name: string;
				schedule: { kind: string; everyMs?: number; expr?: string; tz?: string; at?: string };
				enabled: boolean;
				model?: string;
				prompt?: string;
				sessionTarget?: string;
				lastRun?: { status: string; timestamp: number; error?: string };
			}>;
		};

		const jobs: CronJob[] = (result.jobs || []).map((j) => ({
			id: j.id,
			name: j.name,
			schedule: formatSchedule(j.schedule),
			scheduleHuman: formatSchedule(j.schedule),
			enabled: j.enabled,
			model: j.model || 'default',
			prompt: j.prompt || '',
			sessionTarget: j.sessionTarget || '',
			lastRun: j.lastRun
				? {
						status: j.lastRun.status as 'ok' | 'error' | 'timeout',
						time: j.lastRun.timestamp
					}
				: undefined
		}));

		cronJobs.set(jobs);
	} catch (e) {
		if (DEBUG) console.error('[Gateway] cron.list error:', e);
	}
}

/**
 * Abort the current chat stream.
 */
export async function abortChat(sessionKey: string): Promise<void> {
	if (!client) return;
	try {
		await client.request('chat.abort', { sessionKey });
	} catch (e) {
		if (DEBUG) console.error('[Gateway] chat.abort error:', e);
	}
}

/**
 * Format a cron schedule object into a human-readable string.
 */
function formatSchedule(schedule: { kind: string; everyMs?: number; expr?: string; tz?: string; at?: string }): string {
	if (!schedule || typeof schedule !== 'object') return String(schedule);

	if (schedule.kind === 'every' && schedule.everyMs) {
		const ms = schedule.everyMs;
		if (ms >= 86400000) return `Every ${Math.round(ms / 86400000)}d`;
		if (ms >= 3600000) return `Every ${Math.round(ms / 3600000)}h`;
		if (ms >= 60000) return `Every ${Math.round(ms / 60000)}m`;
		return `Every ${Math.round(ms / 1000)}s`;
	}

	if (schedule.kind === 'cron' || schedule.expr) {
		return `${schedule.expr || '?'}${schedule.tz ? ` (${schedule.tz})` : ''}`;
	}

	if (schedule.kind === 'at' && schedule.at) {
		return `At ${schedule.at}`;
	}

	return schedule.kind || 'unknown';
}

/**
 * Extract text content from a message object.
 */
function extractContent(message: unknown): string {
	if (!message) return '';
	const msg = message as { role?: string; content?: string | Array<{ type: string; text?: string }> };

	if (typeof msg.content === 'string') return msg.content;

	if (Array.isArray(msg.content)) {
		return msg.content
			.filter((p) => p.type === 'text' && typeof p.text === 'string')
			.map((p) => p.text!)
			.join('\n');
	}

	return '';
}
