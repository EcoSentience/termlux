<script lang="ts">
	import type { Session } from '$lib/stores/sessions';

	interface Props {
		session: Session;
		active: boolean;
		onclick: () => void;
	}

	let { session, active, onclick }: Props = $props();

	function formatTime(ts: number): string {
		const now = Date.now();
		const diff = now - ts;
		if (diff < 60_000) return 'now';
		if (diff < 3600_000) return `${Math.floor(diff / 60_000)}m`;
		if (diff < 86400_000) return `${Math.floor(diff / 3600_000)}h`;
		return `${Math.floor(diff / 86400_000)}d`;
	}
</script>

<button class="sidebar-item" class:active {onclick}>
	<div class="item-icon">
		{#if session.type === 'cron'}
			<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
				<circle cx="12" cy="12" r="10" />
				<polyline points="12 6 12 12 16 14" />
			</svg>
		{:else}
			<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
				<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
			</svg>
		{/if}
	</div>
	<div class="item-content">
		<span class="item-name">{session.name}</span>
		{#if session.lastMessage}
			<span class="item-preview">{session.lastMessage}</span>
		{/if}
	</div>
	<span class="item-time">{formatTime(session.lastMessageTime)}</span>
</button>

<style>
	.sidebar-item {
		display: flex;
		align-items: flex-start;
		gap: var(--space-2);
		width: 100%;
		padding: var(--space-2) var(--space-3);
		border-radius: var(--radius-sm);
		border-left: 2px solid transparent;
		text-align: left;
		transition: all var(--duration-fast) var(--ease-out);
	}

	.sidebar-item:hover {
		background: var(--surface-3);
	}

	.sidebar-item.active {
		background: var(--surface-3);
		border-left-color: var(--accent);
	}

	.item-icon {
		flex-shrink: 0;
		color: var(--text-tertiary);
		margin-top: 2px;
	}

	.sidebar-item.active .item-icon {
		color: var(--accent-dim);
	}

	.item-content {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 1px;
	}

	.item-name {
		font-size: var(--text-sm);
		font-weight: 500;
		color: var(--text-primary);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.sidebar-item.active .item-name {
		color: var(--text-primary);
	}

	.item-preview {
		font-size: var(--text-xs);
		color: var(--text-tertiary);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.item-time {
		flex-shrink: 0;
		font-size: var(--text-xs);
		color: var(--text-tertiary);
		margin-top: 2px;
	}
</style>
