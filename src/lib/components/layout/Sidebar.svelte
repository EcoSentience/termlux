<script lang="ts">
	import { sidebarOpen, sidebarCollapsed, currentMode, type Mode } from '$lib/stores/ui';
	import { chatSessions, cronSessions, activeSessionKey, groupSessionsByDate, type Session } from '$lib/stores/sessions';
	import { cronJobs } from '$lib/stores/cron';
	import SidebarItem from './SidebarItem.svelte';
	import { fly, fade } from 'svelte/transition';
	import { goto } from '$app/navigation';

	let cronExpanded = $state(true);
	let searchQuery = $state('');

	const modes: { id: Mode; label: string }[] = [
		{ id: 'status', label: 'General' },
		{ id: 'admin', label: 'Admin' },
		{ id: 'memory', label: 'Memory' },
		{ id: 'help', label: 'Help' }
	];

	let filteredSessions = $derived(
		searchQuery
			? $chatSessions.filter((s) =>
					s.name.toLowerCase().includes(searchQuery.toLowerCase())
				)
			: $chatSessions
	);

	let groupedSessions = $derived(groupSessionsByDate(filteredSessions));

	function selectSession(key: string) {
		activeSessionKey.set(key);
		goto('/');
		if (window.innerWidth < 768) {
			sidebarOpen.set(false);
		}
	}

	function newChat() {
		// Clear active session — ChatView will auto-create one on first message
		activeSessionKey.set(null);
		goto('/');
		if (window.innerWidth < 768) {
			sidebarOpen.set(false);
		}
	}

	function closeSidebar() {
		sidebarOpen.set(false);
	}
</script>

{#if $sidebarOpen}
	<!-- Mobile overlay backdrop -->
	<div
		class="sidebar-backdrop"
		onclick={closeSidebar}
		onkeydown={(e) => e.key === 'Escape' && closeSidebar()}
		role="button"
		tabindex="-1"
		aria-label="Close sidebar"
		transition:fade={{ duration: 200 }}
	></div>

	<aside class="sidebar" class:collapsed={$sidebarCollapsed} transition:fly={{ x: -260, duration: 300, easing: (t) => 1 - Math.pow(1 - t, 3) }}>
		<!-- New Chat -->
		<button class="new-chat-btn" onclick={newChat}>
			<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
				<line x1="12" y1="5" x2="12" y2="19" />
				<line x1="5" y1="12" x2="19" y2="12" />
			</svg>
			<span>New Chat</span>
		</button>

		<!-- Mode Selector -->
		<div class="mode-selector">
			<select
				value={$currentMode}
				onchange={(e) => currentMode.set((e.target as HTMLSelectElement).value as Mode)}
			>
				{#each modes as mode}
					<option value={mode.id}>{mode.label}</option>
				{/each}
			</select>
		</div>

		<!-- Search -->
		<div class="search-wrapper">
			<input
				type="text"
				placeholder="Filter sessions..."
				bind:value={searchQuery}
				class="search-input"
			/>
		</div>

		<!-- Session List -->
		<div class="session-list">
			{#each Object.entries(groupedSessions) as [group, groupSessions] (group)}
				<div class="session-group">
					<span class="group-label">{group}</span>
					{#each groupSessions as session (session.key)}
						<SidebarItem
							{session}
							active={$activeSessionKey === session.key}
							onclick={() => selectSession(session.key)}
						/>
					{/each}
				</div>
			{/each}

			{#if filteredSessions.length === 0}
				<div class="empty-state">
					{searchQuery ? 'No matching sessions' : 'No sessions yet'}
				</div>
			{/if}
		</div>

		<!-- Cron Section -->
		<div class="cron-section">
			<button class="cron-header" onclick={() => (cronExpanded = !cronExpanded)}>
				<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="cron-chevron" class:expanded={cronExpanded}>
					<polyline points="9 18 15 12 9 6" />
				</svg>
				<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<circle cx="12" cy="12" r="10" />
					<polyline points="12 6 12 12 16 14" />
				</svg>
				<span>CRON JOBS</span>
				<span class="cron-count">{$cronJobs.length}</span>
			</button>

			{#if cronExpanded}
				<div class="cron-list" transition:fly={{ y: -10, duration: 200 }}>
					{#each $cronJobs as job (job.id)}
						<a href="/cron" class="cron-item" class:enabled={job.enabled}>
							<span class="cron-dot" class:running={job.lastRun?.status === 'ok'} class:error={job.lastRun?.status === 'error'}></span>
							<div class="cron-info">
								<span class="cron-name">{job.name}</span>
								<span class="cron-schedule">{job.scheduleHuman}</span>
							</div>
						</a>
					{/each}

					{#if $cronJobs.length === 0}
						<div class="empty-state">No cron jobs</div>
					{/if}
				</div>
			{/if}
		</div>

		<!-- Collapse Toggle -->
		<div class="sidebar-footer">
			<a href="/files" class="footer-link">
				<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
					<polyline points="14 2 14 8 20 8" />
				</svg>
				<span>Files</span>
			</a>
			<a href="/usage" class="footer-link">
				<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<path d="M18 20V10" /><path d="M12 20V4" /><path d="M6 20v-6" />
				</svg>
				<span>Usage</span>
			</a>
			<a href="/settings" class="footer-link">
				<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<circle cx="12" cy="12" r="3" />
					<path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
				</svg>
				<span>Settings</span>
			</a>
		</div>
	</aside>
{/if}

<style>
	.sidebar-backdrop {
		display: none;
		position: fixed;
		inset: 0;
		background: rgba(0, 0, 0, 0.5);
		z-index: 199;
	}

	@media (max-width: 768px) {
		.sidebar-backdrop {
			display: block;
		}
	}

	.sidebar {
		display: flex;
		flex-direction: column;
		width: var(--sidebar-w);
		height: 100%;
		background: var(--surface-2);
		border-right: 1px solid var(--border);
		overflow: hidden;
		z-index: 200;
	}

	@media (max-width: 768px) {
		.sidebar {
			position: fixed;
			top: 0;
			left: 0;
			height: 100dvh;
			box-shadow: var(--shadow-lg);
		}
	}

	.new-chat-btn {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		margin: var(--space-3);
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--accent-dim);
		border-radius: var(--radius-md);
		color: var(--accent);
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		font-weight: 500;
		transition: all var(--duration-fast) var(--ease-out);
	}

	.new-chat-btn:hover {
		background: var(--accent-subtle);
		border-color: var(--accent);
		box-shadow: var(--glow-green);
	}

	.mode-selector {
		padding: 0 var(--space-3);
		margin-bottom: var(--space-2);
	}

	.mode-selector select {
		width: 100%;
		font-size: var(--text-xs);
		padding: var(--space-1) var(--space-2);
		background: var(--surface-3);
		color: var(--text-secondary);
		cursor: pointer;
	}

	.search-wrapper {
		padding: 0 var(--space-3);
		margin-bottom: var(--space-2);
	}

	.search-input {
		width: 100%;
		font-size: var(--text-xs);
		padding: var(--space-1) var(--space-2);
		background: var(--surface-1);
	}

	.session-list {
		flex: 1;
		overflow-y: auto;
		padding: 0 var(--space-2);
	}

	.session-group {
		margin-bottom: var(--space-2);
	}

	.group-label {
		display: block;
		padding: var(--space-1) var(--space-2);
		font-family: var(--font-sans);
		font-size: var(--text-xs);
		font-weight: 600;
		color: var(--text-tertiary);
		text-transform: uppercase;
		letter-spacing: 0.08em;
	}

	.empty-state {
		padding: var(--space-4);
		text-align: center;
		font-size: var(--text-xs);
		color: var(--text-tertiary);
	}

	/* Cron Section */
	.cron-section {
		border-top: 1px solid var(--border);
		padding: var(--space-2) 0;
	}

	.cron-header {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		width: 100%;
		padding: var(--space-2) var(--space-3);
		font-family: var(--font-sans);
		font-size: var(--text-xs);
		font-weight: 600;
		color: var(--text-tertiary);
		text-transform: uppercase;
		letter-spacing: 0.08em;
		transition: color var(--duration-fast) var(--ease-out);
	}

	.cron-header:hover {
		color: var(--text-secondary);
	}

	.cron-chevron {
		transition: transform var(--duration-fast) var(--ease-out);
	}

	.cron-chevron.expanded {
		transform: rotate(90deg);
	}

	.cron-count {
		margin-left: auto;
		color: var(--text-tertiary);
		font-family: var(--font-mono);
		font-size: var(--text-xs);
	}

	.cron-list {
		padding: 0 var(--space-2);
	}

	.cron-item {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		padding: var(--space-2) var(--space-3);
		border-radius: var(--radius-sm);
		color: var(--text-secondary);
		text-decoration: none;
		transition: background var(--duration-fast) var(--ease-out);
	}

	.cron-item:hover {
		background: var(--surface-3);
	}

	.cron-item:not(.enabled) {
		opacity: 0.5;
	}

	.cron-dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--text-tertiary);
		flex-shrink: 0;
	}

	.cron-dot.running {
		background: var(--status-ok);
	}

	.cron-dot.error {
		background: var(--status-error);
	}

	.cron-info {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	.cron-name {
		font-family: var(--font-mono);
		font-size: var(--text-xs);
		color: var(--text-primary);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.cron-schedule {
		font-size: var(--text-xs);
		color: var(--text-tertiary);
	}

	/* Footer */
	.sidebar-footer {
		display: flex;
		border-top: 1px solid var(--border);
		padding: var(--space-2);
		gap: var(--space-1);
	}

	.footer-link {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		padding: var(--space-2) var(--space-1);
		border-radius: var(--radius-sm);
		color: var(--text-tertiary);
		font-family: var(--font-sans);
		font-size: 9px;
		text-decoration: none;
		transition: all var(--duration-fast) var(--ease-out);
	}

	.footer-link:hover {
		color: var(--text-secondary);
		background: var(--surface-3);
	}
</style>
