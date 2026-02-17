<script lang="ts">
	import { get } from 'svelte/store';
	import { connection, hasCredentials } from '$lib/stores/connection';
	import { fileToolSettings } from '$lib/stores/fileTools';
	import { createGatewayFileProvider } from '$lib/files/gatewayProvider';
	import type { FileEntry } from '$lib/files/provider';
	import { parentPath, validateRelativePath } from '$lib/files/provider';

	let currentPath = $state('');
	let entries = $state<FileEntry[]>([]);
	let selectedFilePath = $state<string | null>(null);
	let fileContent = $state('');
	let listError = $state('');
	let fileError = $state('');
	let loadingList = $state(false);
	let loadingFile = $state(false);
	let refreshKey = $state('');
	let listReq = 0;
	let readReq = 0;

	function providerFromState() {
		const conn = get(connection);
		const tools = get(fileToolSettings);
		if (!conn.token) return null;
		if (conn.gatewayMode === 'direct' && !conn.gatewayUrl) return null;
		return createGatewayFileProvider(
			{ url: conn.gatewayUrl, token: conn.token, mode: conn.gatewayMode },
			tools
		);
	}

	async function loadEntries(path: string) {
		const safePath = validateRelativePath(path);
		const provider = providerFromState();
		if (!provider) {
			entries = [];
			listError = 'Configure and save your gateway connection first.';
			return;
		}

		const requestId = ++listReq;
		loadingList = true;
		listError = '';

		try {
			const listed = await provider.list(safePath);
			if (requestId !== listReq) return;
			currentPath = safePath;
			entries = listed;
		} catch (error) {
			if (requestId !== listReq) return;
			entries = [];
			listError = error instanceof Error ? error.message : 'Unable to list files.';
		} finally {
			if (requestId === listReq) loadingList = false;
		}
	}

	async function openFile(path: string) {
		const safePath = validateRelativePath(path);
		const provider = providerFromState();
		if (!provider) {
			fileError = 'Configure and save your gateway connection first.';
			return;
		}

		const requestId = ++readReq;
		loadingFile = true;
		fileError = '';
		selectedFilePath = safePath;
		fileContent = '';

		try {
			const content = await provider.read(safePath);
			if (requestId !== readReq) return;
			fileContent = content;
		} catch (error) {
			if (requestId !== readReq) return;
			fileError = error instanceof Error ? error.message : 'Unable to read file.';
		} finally {
			if (requestId === readReq) loadingFile = false;
		}
	}

	async function openEntry(entry: FileEntry) {
		if (entry.type === 'directory') {
			selectedFilePath = null;
			fileContent = '';
			fileError = '';
			await loadEntries(entry.path);
			return;
		}
		await openFile(entry.path);
	}

	function goUp() {
		void loadEntries(parentPath(currentPath));
	}

	$effect(() => {
		const key = [
			$hasCredentials ? '1' : '0',
			$connection.gatewayMode,
			$connection.gatewayUrl,
			$connection.token,
			$fileToolSettings.toolName,
			$fileToolSettings.listAction,
			$fileToolSettings.readAction
		].join('|');

		if (key === refreshKey) return;
		refreshKey = key;

		selectedFilePath = null;
		fileContent = '';
		fileError = '';
		currentPath = '';

		if (!$hasCredentials) {
			entries = [];
			listError = 'Configure and save your gateway connection first.';
			return;
		}

		void loadEntries('');
	});
</script>

<svelte:head>
	<title>Files - termlux</title>
</svelte:head>

<div class="files-page">
	<div class="file-explorer">
		<div class="explorer-header">
			<h2 class="explorer-title">Files</h2>
			<div class="explorer-path-row">
				<button class="up-btn" onclick={goUp} disabled={!currentPath || loadingList} aria-label="Go up">..</button>
				<span class="explorer-path">/{currentPath || ''}</span>
			</div>
		</div>

		<div class="file-list">
			{#if loadingList}
				<div class="explorer-message">Loading…</div>
			{:else if listError}
				<div class="explorer-message error">{listError}</div>
			{:else if entries.length === 0}
				<div class="explorer-message">No files or directories in this path.</div>
			{:else}
				{#each entries as entry (entry.path)}
					<button
						class="file-item"
						class:active={selectedFilePath === entry.path}
						class:directory={entry.type === 'directory'}
						onclick={() => void openEntry(entry)}
					>
						{#if entry.type === 'directory'}
							<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
								<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
							</svg>
						{:else}
							<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
								<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
								<polyline points="14 2 14 8 20 8" />
							</svg>
						{/if}
						<span>{entry.name}</span>
					</button>
				{/each}
			{/if}
		</div>
	</div>

	<div class="file-viewer">
		{#if selectedFilePath}
			<div class="viewer-header">
				<span class="viewer-filename">{selectedFilePath}</span>
				<span class="viewer-badge">Read-only</span>
			</div>
			<div class="viewer-content">
				{#if loadingFile}
					<div class="viewer-message">Loading file…</div>
				{:else if fileError}
					<div class="viewer-message error">{fileError}</div>
				{:else}
					<textarea class="code-view" value={fileContent} readonly spellcheck="false"></textarea>
				{/if}
			</div>
		{:else}
			<div class="viewer-empty">
				<p>Select a file to view its contents.</p>
				<p class="text-muted">Writing files is intentionally disabled in v1.</p>
			</div>
		{/if}
	</div>
</div>

<style>
	.files-page {
		display: grid;
		grid-template-columns: 280px 1fr;
		height: 100%;
		overflow: hidden;
	}

	.file-explorer {
		background: var(--surface-2);
		border-right: 1px solid var(--border);
		overflow-y: auto;
	}

	.explorer-header {
		padding: var(--space-3) var(--space-4);
		border-bottom: 1px solid var(--border);
	}

	.explorer-title {
		font-family: var(--font-sans);
		font-size: var(--text-xs);
		font-weight: 600;
		color: var(--text-tertiary);
		text-transform: uppercase;
		letter-spacing: 0.08em;
		margin-bottom: var(--space-2);
	}

	.explorer-path-row {
		display: flex;
		align-items: center;
		gap: var(--space-2);
	}

	.up-btn {
		padding: 2px 8px;
		border: 1px solid var(--border-active);
		border-radius: var(--radius-sm);
		font-family: var(--font-mono);
		font-size: var(--text-xs);
		color: var(--text-secondary);
	}

	.up-btn:disabled {
		opacity: 0.5;
		cursor: default;
	}

	.explorer-path {
		font-family: var(--font-mono);
		font-size: var(--text-xs);
		color: var(--text-secondary);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.file-list {
		padding: var(--space-2);
	}

	.file-item {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		width: 100%;
		padding: var(--space-1) var(--space-3);
		border-radius: var(--radius-sm);
		font-size: var(--text-xs);
		color: var(--text-secondary);
		text-align: left;
		transition: all var(--duration-fast) var(--ease-out);
	}

	.file-item:hover {
		background: var(--surface-3);
		color: var(--text-primary);
	}

	.file-item.active {
		background: var(--surface-3);
		color: var(--accent);
	}

	.file-item.directory {
		color: var(--amber-dim);
	}

	.explorer-message {
		padding: var(--space-3);
		font-size: var(--text-xs);
		color: var(--text-tertiary);
	}

	.explorer-message.error,
	.viewer-message.error {
		color: var(--status-error);
	}

	.file-viewer {
		display: flex;
		flex-direction: column;
		overflow: hidden;
	}

	.viewer-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: var(--space-2) var(--space-4);
		border-bottom: 1px solid var(--border);
		background: var(--surface-1);
	}

	.viewer-filename {
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		color: var(--text-primary);
	}

	.viewer-badge {
		font-family: var(--font-mono);
		font-size: var(--text-xs);
		padding: 2px 8px;
		border: 1px solid var(--border-active);
		border-radius: var(--radius-sm);
		color: var(--text-tertiary);
	}

	.viewer-content {
		flex: 1;
		overflow: hidden;
	}

	.code-view {
		width: 100%;
		height: 100%;
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		line-height: var(--leading-relaxed);
		color: var(--text-primary);
		background: var(--surface-0);
		border: none;
		padding: var(--space-4);
		resize: none;
		outline: none;
		tab-size: 2;
	}

	.viewer-empty,
	.viewer-message {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-direction: column;
		gap: var(--space-2);
		color: var(--text-tertiary);
		font-size: var(--text-sm);
		padding: var(--space-4);
	}

	.text-muted {
		font-size: var(--text-xs);
	}

	@media (max-width: 768px) {
		.files-page {
			grid-template-columns: 1fr;
		}

		.file-explorer {
			border-right: none;
			border-bottom: 1px solid var(--border);
			max-height: 240px;
		}
	}
</style>
