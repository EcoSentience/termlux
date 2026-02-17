<script lang="ts">
	import { sidebarOpen, commandPaletteOpen } from '$lib/stores/ui';
	import { activeSession } from '$lib/stores/sessions';
	import { connection } from '$lib/stores/connection';
	import ConnectionDot from '$lib/components/shared/ConnectionDot.svelte';

	let editingName = $state(false);
	let nameInput = $state('');

	function toggleSidebar() {
		sidebarOpen.update((v) => !v);
	}

	function startRename() {
		if ($activeSession) {
			nameInput = $activeSession.name;
			editingName = true;
		}
	}

	function finishRename() {
		editingName = false;
		// TODO: persist rename via gateway
	}

	function handleNameKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter') finishRename();
		if (e.key === 'Escape') editingName = false;
	}
</script>

<header class="topbar">
	<div class="topbar-left">
		<button class="topbar-btn" onclick={toggleSidebar} aria-label="Toggle sidebar">
			<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
				<line x1="3" y1="6" x2="21" y2="6" />
				<line x1="3" y1="12" x2="21" y2="12" />
				<line x1="3" y1="18" x2="21" y2="18" />
			</svg>
		</button>
		<span class="topbar-logo">&gt;_</span>
		<span class="topbar-title">termlux</span>
	</div>

	<div class="topbar-center">
		{#if editingName}
			<input
				class="session-name-input"
				bind:value={nameInput}
				onblur={finishRename}
				onkeydown={handleNameKeydown}
			/>
		{:else if $activeSession}
			<button class="session-name" onclick={startRename} title="Click to rename">
				{$activeSession.name}
			</button>
		{:else}
			<span class="session-name placeholder">No active session</span>
		{/if}
	</div>

	<div class="topbar-right">
		<button
			class="topbar-btn"
			onclick={() => commandPaletteOpen.set(true)}
			aria-label="Command palette"
			title="Ctrl+K"
		>
			<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
				<circle cx="11" cy="11" r="8" />
				<line x1="21" y1="21" x2="16.65" y2="16.65" />
			</svg>
		</button>
		<ConnectionDot status={$connection.status} />
	</div>
</header>

<style>
	.topbar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: var(--topbar-h);
		padding: 0 var(--space-4);
		background: var(--surface-1);
		border-bottom: 1px solid var(--border);
		z-index: 100;
		gap: var(--space-4);
	}

	.topbar-left,
	.topbar-right {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		flex-shrink: 0;
	}

	.topbar-center {
		flex: 1;
		display: flex;
		justify-content: center;
		min-width: 0;
	}

	.topbar-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 32px;
		height: 32px;
		border-radius: var(--radius-sm);
		color: var(--text-secondary);
		transition: color var(--duration-fast) var(--ease-out),
		            background var(--duration-fast) var(--ease-out);
	}

	.topbar-btn:hover {
		color: var(--text-primary);
		background: var(--surface-3);
	}

	.topbar-logo {
		font-size: var(--text-lg);
		line-height: 1;
	}

	.topbar-title {
		font-size: var(--text-sm);
		font-weight: 600;
		color: var(--text-secondary);
		letter-spacing: 0.05em;
		text-transform: uppercase;
	}

	.session-name {
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		color: var(--text-primary);
		padding: var(--space-1) var(--space-3);
		border-radius: var(--radius-sm);
		max-width: 300px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		transition: background var(--duration-fast) var(--ease-out);
	}

	.session-name:hover {
		background: var(--surface-3);
	}

	.session-name.placeholder {
		color: var(--text-tertiary);
		cursor: default;
	}

	.session-name.placeholder:hover {
		background: none;
	}

	.session-name-input {
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		text-align: center;
		width: 300px;
		padding: var(--space-1) var(--space-3);
	}

	@media (max-width: 768px) {
		.topbar-title {
			display: none;
		}

		.session-name {
			max-width: 180px;
			font-size: var(--text-xs);
		}
	}
</style>
