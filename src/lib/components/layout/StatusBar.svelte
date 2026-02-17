<script lang="ts">
	import { connection } from '$lib/stores/connection';
	import { currentMode } from '$lib/stores/ui';
	import { usage, formatTokens, formatCost } from '$lib/stores/usage';
	import { activeSession } from '$lib/stores/sessions';
	import { browser } from '$app/environment';
	import { onMount } from 'svelte';

	const statusLabels: Record<string, string> = {
		disconnected: 'Disconnected',
		connecting: 'Connecting...',
		authenticating: 'Authenticating...',
		connected: 'Connected',
		error: 'Connection Error'
	};

	let gitInfo = $state<{
		branch: string;
		commit: string;
		commitMsg: string;
		behind: number;
		ahead: number;
		dirty: boolean;
	} | null>(null);

	async function fetchGitStatus(): Promise<boolean> {
		if (!browser) return false;
		try {
			const res = await fetch('/api/git-status');
			if (res.ok) {
				gitInfo = await res.json();
				return true;
			} else {
				gitInfo = null;
				return false;
			}
		} catch {
			/* dev server might not be ready */
			return false;
		}
	}

	onMount(() => {
		let interval: ReturnType<typeof setInterval> | null = null;
		fetchGitStatus().then((enabled) => {
			if (enabled) {
				interval = setInterval(() => {
					void fetchGitStatus();
				}, 60_000);
			}
		});
		return () => {
			if (interval) clearInterval(interval);
		};
	});
</script>

<footer class="statusbar">
	<div class="statusbar-left">
		<span class="status-indicator" class:ok={$connection.status === 'connected'}>
			{statusLabels[$connection.status] || 'Unknown'}
		</span>
		{#if $connection.gatewayMode === 'proxy'}
			<span class="status-dim">/gateway (proxy)</span>
		{:else if $connection.gatewayUrl}
			<span class="status-dim">{$connection.gatewayUrl.replace(/^https?:\/\//, '')}</span>
		{/if}
	</div>

	<div class="statusbar-center">
		{#if $currentMode !== 'status'}
			<span class="mode-badge">[{$currentMode}]</span>
		{/if}
	</div>

	<div class="statusbar-right">
		{#if gitInfo}
			<span class="git-badge" title="{gitInfo.commitMsg}">
				<span class="git-branch">{gitInfo.branch}</span>
				<span class="git-commit">{gitInfo.commit}</span>
			</span>
			{#if gitInfo.behind > 0}
				<span class="git-behind" title="{gitInfo.behind} commit{gitInfo.behind > 1 ? 's' : ''} behind upstream">-{gitInfo.behind}</span>
			{/if}
			{#if gitInfo.ahead > 0}
				<span class="git-ahead" title="{gitInfo.ahead} ahead of upstream">+{gitInfo.ahead}</span>
			{/if}
			{#if gitInfo.dirty}
				<span class="git-dirty" title="Uncommitted changes">*</span>
			{/if}
			<span class="status-separator">|</span>
		{/if}
		{#if $activeSession}
			<span class="status-dim">{formatTokens($usage.sessionTokens)} tokens</span>
			<span class="status-separator">|</span>
		{/if}
		<span class="model-badge">{$usage.currentModel}</span>
		{#if $usage.cost30d > 0}
			<span class="status-separator">|</span>
			<span class="status-dim">{formatCost($usage.cost30d)}/30d</span>
		{/if}
	</div>
</footer>

<style>
	.statusbar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: var(--statusbar-h);
		padding: 0 var(--space-4);
		background: var(--surface-1);
		border-top: 1px solid var(--border);
		font-family: var(--font-mono);
		font-size: var(--text-xs);
		color: var(--text-tertiary);
		z-index: 100;
		gap: var(--space-4);
	}

	.statusbar-left,
	.statusbar-center,
	.statusbar-right {
		display: flex;
		align-items: center;
		gap: var(--space-2);
	}

	.statusbar-left { flex: 1; }
	.statusbar-center { flex-shrink: 0; }
	.statusbar-right { flex: 1; justify-content: flex-end; }

	.status-indicator {
		color: var(--text-tertiary);
	}

	.status-indicator.ok {
		color: var(--accent-dim);
	}

	.status-dim {
		color: var(--text-tertiary);
	}

	.status-separator {
		color: var(--surface-4);
	}

	.mode-badge {
		color: var(--accent);
		font-weight: 500;
	}

	.model-badge {
		color: var(--text-secondary);
	}

	/* Git status */
	.git-badge {
		display: flex;
		align-items: center;
		gap: 4px;
	}

	.git-branch {
		color: var(--accent-dim);
	}

	.git-commit {
		color: var(--text-tertiary);
	}

	.git-behind {
		color: var(--status-warn);
	}

	.git-ahead {
		color: var(--accent-dim);
	}

	.git-dirty {
		color: var(--status-warn);
		font-weight: 700;
	}

	@media (max-width: 768px) {
		.statusbar {
			display: none;
		}
	}
</style>
