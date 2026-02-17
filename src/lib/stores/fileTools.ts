import { writable } from 'svelte/store';
import { browser } from '$app/environment';

export interface FileToolSettings {
	toolName: string;
	listAction: string;
	readAction: string;
}

const STORAGE_KEY = 'file_tool_settings_v1';

const defaults: FileToolSettings = {
	toolName: 'files',
	listAction: 'list',
	readAction: 'read'
};

function loadSettings(): FileToolSettings {
	if (!browser) return defaults;
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return defaults;
		const parsed = JSON.parse(raw) as Partial<FileToolSettings>;
		return {
			toolName: typeof parsed.toolName === 'string' && parsed.toolName ? parsed.toolName : defaults.toolName,
			listAction: typeof parsed.listAction === 'string' && parsed.listAction ? parsed.listAction : defaults.listAction,
			readAction: typeof parsed.readAction === 'string' && parsed.readAction ? parsed.readAction : defaults.readAction
		};
	} catch {
		return defaults;
	}
}

export const fileToolSettings = writable<FileToolSettings>(loadSettings());

export function saveFileToolSettings(settings: FileToolSettings) {
	fileToolSettings.set(settings);
	if (!browser) return;
	localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export function resetFileToolSettings() {
	saveFileToolSettings(defaults);
}
