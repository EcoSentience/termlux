import { writable, derived, get } from 'svelte/store';
import { activeSessionKey } from './sessions';

export interface ChatMessage {
	id: string;
	role: 'user' | 'assistant' | 'system';
	content: string;
	timestamp: number;
	model?: string;
	tokenCount?: number;
	toolCalls?: ToolCall[];
}

export interface ToolCall {
	id: string;
	name: string;
	args: string;
	result?: string;
	status: 'pending' | 'running' | 'done' | 'error';
}

// Messages keyed by session
export const messagesBySession = writable<Map<string, ChatMessage[]>>(new Map());

export const currentMessages = derived(
	[messagesBySession, activeSessionKey],
	([$map, $key]) => ($key ? $map.get($key) || [] : [])
);

export const isStreaming = writable(false);
export const streamingContent = writable('');

export function addMessage(sessionKey: string, msg: ChatMessage) {
	messagesBySession.update((map) => {
		const msgs = map.get(sessionKey) || [];
		map.set(sessionKey, [...msgs, msg]);
		return new Map(map);
	});
}

export function updateLastMessage(sessionKey: string, content: string) {
	messagesBySession.update((map) => {
		const msgs = map.get(sessionKey) || [];
		if (msgs.length > 0) {
			const last = msgs[msgs.length - 1];
			msgs[msgs.length - 1] = { ...last, content };
			map.set(sessionKey, [...msgs]);
		}
		return new Map(map);
	});
}

export function clearSessionMessages(sessionKey: string) {
	messagesBySession.update((map) => {
		map.delete(sessionKey);
		return new Map(map);
	});
}
