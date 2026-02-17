import { writable, derived } from 'svelte/store';

export interface Session {
	key: string;
	name: string;
	lastMessage: string;
	lastMessageTime: number;
	tokenCount: number;
	model: string;
	type: 'chat' | 'cron';
	cronJobId?: string;
	active: boolean;
}

export const sessions = writable<Session[]>([]);
export const activeSessionKey = writable<string | null>(null);

export const activeSession = derived(
	[sessions, activeSessionKey],
	([$sessions, $key]) => $sessions.find((s) => s.key === $key) || null
);

export const chatSessions = derived(sessions, ($s) =>
	$s.filter((s) => s.type === 'chat').sort((a, b) => b.lastMessageTime - a.lastMessageTime)
);

export const cronSessions = derived(sessions, ($s) =>
	$s.filter((s) => s.type === 'cron').sort((a, b) => a.name.localeCompare(b.name))
);

export function groupSessionsByDate(sessionList: Session[]): Record<string, Session[]> {
	const now = Date.now();
	const today = new Date();
	today.setHours(0, 0, 0, 0);
	const todayMs = today.getTime();
	const yesterdayMs = todayMs - 86400000;
	const weekMs = todayMs - 7 * 86400000;

	const groups: Record<string, Session[]> = {};

	for (const s of sessionList) {
		let label: string;
		if (s.lastMessageTime >= todayMs) label = 'Today';
		else if (s.lastMessageTime >= yesterdayMs) label = 'Yesterday';
		else if (s.lastMessageTime >= weekMs) label = 'This Week';
		else label = 'Older';

		if (!groups[label]) groups[label] = [];
		groups[label].push(s);
	}

	return groups;
}
