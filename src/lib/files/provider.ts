export type FileEntryType = 'file' | 'directory';

export interface FileEntry {
	name: string;
	path: string;
	type: FileEntryType;
	size?: number;
}

export interface FileProvider {
	list(path: string): Promise<FileEntry[]>;
	read(path: string): Promise<string>;
}

export function validateRelativePath(path: string): string {
	const value = path.trim();
	if (!value) return '';
	if (value.includes('\u0000')) {
		throw new Error('Invalid path: null bytes are not allowed.');
	}
	if (value.startsWith('/') || /^[A-Za-z]:[\\/]/.test(value)) {
		throw new Error('Invalid path: absolute paths are not allowed.');
	}
	const segments = value.split('/').filter(Boolean);
	if (segments.some((segment) => segment === '..')) {
		throw new Error('Invalid path: parent traversal is not allowed.');
	}
	return segments.join('/');
}

export function parentPath(path: string): string {
	const normalized = validateRelativePath(path);
	if (!normalized) return '';
	const segments = normalized.split('/');
	segments.pop();
	return segments.join('/');
}

export function basename(path: string): string {
	const normalized = validateRelativePath(path);
	if (!normalized) return '';
	const segments = normalized.split('/');
	return segments[segments.length - 1] || '';
}
