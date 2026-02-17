<script lang="ts">
	import '../app.css';
	import TopBar from '$lib/components/layout/TopBar.svelte';
	import Sidebar from '$lib/components/layout/Sidebar.svelte';
	import StatusBar from '$lib/components/layout/StatusBar.svelte';
	import { sidebarOpen } from '$lib/stores/ui';
	import { increaseFontSize, decreaseFontSize } from '$lib/stores/ui';
	import { commandPaletteOpen } from '$lib/stores/ui';
	import { hasCredentials } from '$lib/stores/connection';
	import { connectGateway } from '$lib/gateway/index';
	import { browser } from '$app/environment';
	import { get } from 'svelte/store';

	const DEBUG = import.meta.env.DEV;

	let { children } = $props();

	// Auto-connect to gateway on app load if credentials exist
	if (browser && get(hasCredentials)) {
		connectGateway().catch((e) => {
			if (DEBUG) console.error('[Layout] Auto-connect failed:', e);
		});
	}

	// Global keyboard shortcuts
	if (browser) {
		document.addEventListener('keydown', (e) => {
			// Ctrl+K: command palette
			if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
				e.preventDefault();
				commandPaletteOpen.update((v) => !v);
			}

			// Ctrl+B: toggle sidebar
			if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
				e.preventDefault();
				sidebarOpen.update((v) => !v);
			}

			// Ctrl+=: increase font size
			if ((e.ctrlKey || e.metaKey) && (e.key === '=' || e.key === '+')) {
				e.preventDefault();
				increaseFontSize();
			}

			// Ctrl+-: decrease font size
			if ((e.ctrlKey || e.metaKey) && e.key === '-') {
				e.preventDefault();
				decreaseFontSize();
			}
		});
	}
</script>

<div class="shell" class:sidebar-hidden={!$sidebarOpen}>
	<div class="shell-topbar">
		<TopBar />
	</div>
	<div class="shell-sidebar">
		<Sidebar />
	</div>
	<main class="shell-content">
		{@render children()}
	</main>
	<div class="shell-statusbar">
		<StatusBar />
	</div>
</div>

<style>
	.shell {
		display: grid;
		grid-template-rows: var(--topbar-h) 1fr var(--statusbar-h);
		grid-template-columns: var(--sidebar-w) 1fr;
		grid-template-areas:
			"topbar topbar"
			"sidebar content"
			"statusbar statusbar";
		height: 100dvh;
		width: 100dvw;
		overflow: hidden;
		background: var(--surface-0);
	}

	.shell.sidebar-hidden {
		grid-template-columns: 0 1fr;
	}

	.shell-topbar {
		grid-area: topbar;
	}

	.shell-sidebar {
		grid-area: sidebar;
		overflow: hidden;
	}

	.shell-content {
		grid-area: content;
		overflow: hidden;
		display: flex;
		flex-direction: column;
	}

	.shell-statusbar {
		grid-area: statusbar;
	}

	@media (max-width: 768px) {
		.shell {
			grid-template-columns: 0 1fr;
			grid-template-rows: var(--topbar-h) 1fr;
			grid-template-areas:
				"topbar topbar"
				"sidebar content";
		}

		.shell-statusbar {
			display: none;
		}

		.shell-sidebar {
			position: fixed;
			z-index: 200;
		}
	}
</style>
