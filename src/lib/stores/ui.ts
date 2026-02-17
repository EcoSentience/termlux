import { writable, derived } from 'svelte/store';
import { browser } from '$app/environment';

export const sidebarOpen = writable(true);
export const sidebarCollapsed = writable(false);
export const commandPaletteOpen = writable(false);

// Extend this union if your agent supports additional slash modes.
export type Mode = 'status' | 'admin' | 'memory' | 'help';
export const currentMode = writable<Mode>('status');

// Font scaling (persisted in localStorage)
const savedScale = browser ? parseFloat(localStorage.getItem('font-scale') || '1') : 1;
export const fontScale = writable(savedScale);

fontScale.subscribe((val) => {
	if (browser) {
		localStorage.setItem('font-scale', String(val));
		document.documentElement.style.setProperty('--font-scale', String(val));
	}
});

export function increaseFontSize() {
	fontScale.update((s) => Math.min(s + 0.1, 2));
}

export function decreaseFontSize() {
	fontScale.update((s) => Math.max(s - 0.1, 0.6));
}

// Active view for mobile navigation
export type View = 'chat' | 'cron' | 'files' | 'usage' | 'settings';
export const activeView = writable<View>('chat');
