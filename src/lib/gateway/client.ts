import { connection } from '$lib/stores/connection';
import type { GatewayConfig, Frame, ResponseFrame, EventFrame } from './types';
import { buildSignedDevice } from './crypto';

type EventHandler = (payload: unknown) => void;
const DEBUG = import.meta.env.DEV;

function debugLog(...args: unknown[]) {
	if (DEBUG) console.log(...args);
}

function debugError(...args: unknown[]) {
	if (DEBUG) console.error(...args);
}

function resolveWsUrl(config: GatewayConfig): string {
	if (config.mode === 'proxy') {
		const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
		return `${wsProtocol}//${window.location.host}/gateway`;
	}

	const base = config.url.trim().replace(/\/+$/, '');
	if (!/^https?:\/\//i.test(base)) {
		throw new Error('Direct mode requires a full http:// or https:// gateway URL.');
	}
	return base.replace(/^http:/i, 'ws:').replace(/^https:/i, 'wss:');
}

/**
 * WebSocket client for the OpenClaw Gateway.
 * Handles connection, authentication, reconnection, and event routing.
 */
export class GatewayClient {
	private ws: WebSocket | null = null;
	private pendingRequests = new Map<string, {
		resolve: (value: unknown) => void;
		reject: (reason: unknown) => void;
		timeout: ReturnType<typeof setTimeout>;
	}>();
	private eventHandlers = new Map<string, Set<EventHandler>>();
	private reconnectAttempts = 0;
	private maxReconnect = 10;
	private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
	private config: GatewayConfig;
	private destroyed = false;
	private connectResolve: ((value: void) => void) | null = null;

	constructor(config: GatewayConfig) {
		this.config = config;
	}

	async connect(): Promise<void> {
		if (this.destroyed) return;

		connection.update((c) => ({ ...c, status: 'connecting', error: null }));

		return new Promise((resolve, reject) => {
			this.connectResolve = resolve;

			try {
				const wsUrl = resolveWsUrl(this.config);
				this.ws = new WebSocket(wsUrl);

				this.ws.onopen = () => {
					connection.update((c) => ({ ...c, status: 'authenticating' }));
					// Wait for challenge frame from server
				};

				this.ws.onmessage = (event) => {
					try {
						const frame: Frame = JSON.parse(event.data);
						debugLog('[GatewayClient] Frame:', frame.type, (frame as any).event || (frame as any).method || (frame as any).id);
						this.handleFrame(frame);
					} catch (e) {
						debugError('[GatewayClient] Failed to parse frame:', e);
					}
				};

				this.ws.onclose = (event) => {
					connection.update((c) => ({ ...c, status: 'disconnected' }));
					this.cleanupPending();
					if (!this.destroyed && !event.wasClean) {
						this.scheduleReconnect();
					}
				};

				this.ws.onerror = () => {
					connection.update((c) => ({
						...c,
						status: 'error',
						error: 'WebSocket connection failed'
					}));
					reject(new Error('WebSocket connection failed'));
				};
			} catch (e) {
				connection.update((c) => ({
					...c,
					status: 'error',
					error: String(e)
				}));
				reject(e);
			}
		});
	}

	private handleFrame(frame: Frame) {
		if (frame.type === 'event') {
			const eventFrame = frame as EventFrame;
			if (eventFrame.event === 'connect.challenge') {
				this.handleChallenge(eventFrame);
			} else {
				this.handleEvent(eventFrame);
			}
		} else if (frame.type === 'res') {
			this.handleResponse(frame as ResponseFrame);
		}
	}

	private async handleChallenge(frame: EventFrame) {
		const { nonce } = (frame.payload || {}) as { nonce?: string };
		debugLog('[GatewayClient] Challenge received');

		if (!nonce) {
			debugError('[GatewayClient] No nonce in challenge');
			return;
		}

		try {
			const clientId = 'webchat-ui';
			const clientMode = 'webchat';
			const role = 'operator';
			const scopes = ['operator.read', 'operator.write'];

			// Build cryptographically signed device block
			const device = await buildSignedDevice({
				nonce,
				token: this.config.token,
				clientId,
				clientMode,
				role,
				scopes
			});

			const connectParams = {
				minProtocol: 3,
				maxProtocol: 3,
				client: {
					id: clientId,
					version: '0.1.0',
					platform: navigator.platform || 'web',
					mode: clientMode,
					instanceId: this.generateId()
				},
				role,
				scopes,
				device,
				caps: [],
				auth: {
					token: this.config.token
				},
				userAgent: navigator.userAgent,
				locale: navigator.language
			};

			debugLog('[GatewayClient] Sending connect request');
			this.request('connect', connectParams)
				.then(() => {
					this.reconnectAttempts = 0;
					connection.update((c) => ({
						...c,
						status: 'connected',
						lastConnected: Date.now(),
						error: null
					}));
					if (this.connectResolve) {
						this.connectResolve();
						this.connectResolve = null;
					}
				})
				.catch((err) => {
					debugError('[GatewayClient] Connect rejected:', err);
					connection.update((c) => ({
						...c,
						status: 'error',
						error: `Connect rejected: ${err instanceof Error ? err.message : 'request failed'}`
					}));
				});
		} catch (e) {
			debugError('[GatewayClient] Failed to build connect request:', e);
			connection.update((c) => ({
				...c,
				status: 'error',
				error: `Auth crypto failed: ${e instanceof Error ? e.message : String(e)}`
			}));
		}
	}

	private handleEvent(frame: EventFrame) {
		debugLog('[GatewayClient] Event:', frame.event);

		// Handle successful connection
		if (frame.event === 'hello-ok' || frame.event === 'connect.ok' || frame.event === 'hello') {
			this.reconnectAttempts = 0;
			connection.update((c) => ({
				...c,
				status: 'connected',
				lastConnected: Date.now(),
				error: null
			}));
			if (this.connectResolve) {
				this.connectResolve();
				this.connectResolve = null;
			}
		}

		// Route to event handlers
		const handlers = this.eventHandlers.get(frame.event);
		if (handlers) {
			for (const handler of handlers) {
				try {
					handler(frame.payload);
				} catch (e) {
					debugError(`[GatewayClient] Event handler error for ${frame.event}:`, e);
				}
			}
		}

		// Also fire wildcard handlers
		const wildcardHandlers = this.eventHandlers.get('*');
		if (wildcardHandlers) {
			for (const handler of wildcardHandlers) {
				try {
					handler({ event: frame.event, payload: frame.payload });
				} catch (e) {
					debugError('[GatewayClient] Wildcard handler error:', e);
				}
			}
		}
	}

	private handleResponse(frame: ResponseFrame) {
		debugLog('[GatewayClient] Response:', frame.id, 'ok:', frame.ok);
		const pending = this.pendingRequests.get(frame.id);
		if (pending) {
			clearTimeout(pending.timeout);
			this.pendingRequests.delete(frame.id);
			if (frame.ok) {
				pending.resolve(frame.payload);
			} else {
				pending.reject(frame.error || { type: 'unknown', message: 'Request failed' });
			}
		}
	}

	/**
	 * Send an RPC request and wait for response.
	 */
	async request(method: string, params?: Record<string, unknown>): Promise<unknown> {
		return new Promise((resolve, reject) => {
			const id = this.generateId();
			const timeout = setTimeout(() => {
				this.pendingRequests.delete(id);
				reject(new Error(`Request timeout: ${method}`));
			}, 30_000);

			this.pendingRequests.set(id, { resolve, reject, timeout });

			this.send({
				type: 'req',
				id,
				method,
				params
			});
		});
	}

	/**
	 * Subscribe to gateway events.
	 * Returns unsubscribe function.
	 */
	on(event: string, handler: EventHandler): () => void {
		if (!this.eventHandlers.has(event)) {
			this.eventHandlers.set(event, new Set());
		}
		this.eventHandlers.get(event)!.add(handler);

		return () => {
			this.eventHandlers.get(event)?.delete(handler);
		};
	}

	/**
	 * Disconnect cleanly.
	 */
	disconnect() {
		this.destroyed = true;
		if (this.reconnectTimer) {
			clearTimeout(this.reconnectTimer);
		}
		this.cleanupPending();
		if (this.ws) {
			this.ws.close(1000, 'Client disconnect');
			this.ws = null;
		}
		connection.update((c) => ({ ...c, status: 'disconnected' }));
	}

	private send(data: unknown) {
		if (this.ws?.readyState === WebSocket.OPEN) {
			this.ws.send(JSON.stringify(data));
		}
	}

	private cleanupPending() {
		for (const [, pending] of this.pendingRequests) {
			clearTimeout(pending.timeout);
			pending.reject(new Error('Connection closed'));
		}
		this.pendingRequests.clear();
	}

	private scheduleReconnect() {
		if (this.reconnectAttempts >= this.maxReconnect) {
			connection.update((c) => ({
				...c,
				status: 'error',
				error: 'Max reconnection attempts reached'
			}));
			return;
		}

		const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30_000);
		this.reconnectAttempts++;

		this.reconnectTimer = setTimeout(() => {
			this.connect().catch(() => {
				// Will be handled by onclose/onerror
			});
		}, delay);
	}

	private generateId(): string {
		return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
	}
}
