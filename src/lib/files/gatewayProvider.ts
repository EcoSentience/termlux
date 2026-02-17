import { invokeTools } from '$lib/gateway/http';
import type { GatewayConfig } from '$lib/gateway/types';
import type { FileProvider, FileEntry, FileEntryType } from './provider';
import { basename, validateRelativePath } from './provider';
import type { FileToolSettings } from '$lib/stores/fileTools';

function normalizeType(value: unknown): FileEntryType {
	if (value === 'directory' || value === 'dir' || value === 'folder') return 'directory';
	return 'file';
}

function normalizeEntry(raw: unknown): FileEntry | null {
	try {
		if (typeof raw === 'string') {
			const path = validateRelativePath(raw);
			return {
				name: basename(path),
				path,
				type: 'file'
			};
		}

		if (!raw || typeof raw !== 'object') return null;
		const item = raw as Record<string, unknown>;

		const rawPath =
			typeof item.path === 'string'
				? item.path
				: typeof item.fullPath === 'string'
					? item.fullPath
					: typeof item.name === 'string'
						? item.name
						: '';

		const path = validateRelativePath(rawPath);
		if (!path && path !== '') return null;

		const type = item.isDirectory === true ? 'directory' : normalizeType(item.type);
		const size = typeof item.size === 'number' ? item.size : undefined;
		const name =
			typeof item.name === 'string' && item.name
				? item.name
				: basename(path);

		if (!name) return null;

		return { name, path, type, size };
	} catch {
		return null;
	}
}

function extractEntries(result: unknown): FileEntry[] {
	const value = result as Record<string, unknown> | unknown[] | null;
	const candidates: unknown[] = Array.isArray(value)
		? value
		: Array.isArray((value as Record<string, unknown> | null)?.entries)
			? ((value as Record<string, unknown>).entries as unknown[])
			: Array.isArray((value as Record<string, unknown> | null)?.items)
				? ((value as Record<string, unknown>).items as unknown[])
				: Array.isArray((value as Record<string, unknown> | null)?.files)
					? ((value as Record<string, unknown>).files as unknown[])
					: Array.isArray((value as Record<string, unknown> | null)?.children)
						? ((value as Record<string, unknown>).children as unknown[])
						: [];

	const entries: FileEntry[] = [];
	for (const item of candidates) {
		const normalized = normalizeEntry(item);
		if (normalized) entries.push(normalized);
	}

	entries.sort((a, b) => {
		if (a.type !== b.type) return a.type === 'directory' ? -1 : 1;
		return a.name.localeCompare(b.name);
	});

	return entries;
}

function extractContent(result: unknown): string {
	if (typeof result === 'string') return result;
	if (!result || typeof result !== 'object') {
		throw new Error('File read response did not contain text content.');
	}

	const value = result as Record<string, unknown>;
	if (typeof value.content === 'string') return value.content;
	if (typeof value.text === 'string') return value.text;

	if (value.file && typeof value.file === 'object') {
		const nested = value.file as Record<string, unknown>;
		if (typeof nested.content === 'string') return nested.content;
		if (typeof nested.text === 'string') return nested.text;
	}

	throw new Error('File read response did not contain text content.');
}

export function createGatewayFileProvider(config: GatewayConfig, tools: FileToolSettings): FileProvider {
	return {
		async list(path: string): Promise<FileEntry[]> {
			const safePath = validateRelativePath(path);
			const response = await invokeTools(config, {
				tool: tools.toolName,
				action: tools.listAction,
				args: { path: safePath }
			});

			if (!response.ok) {
				throw new Error(response.error?.message || 'File listing failed.');
			}

			return extractEntries(response.result).map((entry) => {
				if (!safePath) return entry;
				if (entry.path.startsWith(`${safePath}/`) || entry.path === safePath) return entry;
				if (!entry.path.includes('/')) {
					return { ...entry, path: `${safePath}/${entry.path}` };
				}
				return entry;
			});
		},

		async read(path: string): Promise<string> {
			const safePath = validateRelativePath(path);
			if (!safePath) {
				throw new Error('Select a file path to open.');
			}

			const response = await invokeTools(config, {
				tool: tools.toolName,
				action: tools.readAction,
				args: { path: safePath }
			});

			if (!response.ok) {
				throw new Error(response.error?.message || 'File read failed.');
			}

			return extractContent(response.result);
		}
	};
}
