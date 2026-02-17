<script lang="ts">
	import type { ConnectionStatus } from '$lib/stores/connection';

	interface Props {
		status: ConnectionStatus;
	}

	let { status }: Props = $props();

	const labels: Record<ConnectionStatus, string> = {
		disconnected: 'Disconnected',
		connecting: 'Connecting',
		authenticating: 'Authenticating',
		connected: 'Connected',
		error: 'Error'
	};
</script>

<div class="dot-wrapper" title={labels[status]}>
	<span class="dot" class:connected={status === 'connected'} class:error={status === 'error'} class:connecting={status === 'connecting' || status === 'authenticating'}></span>
</div>

<style>
	.dot-wrapper {
		display: flex;
		align-items: center;
		padding: var(--space-1);
	}

	.dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--text-tertiary);
		transition: background var(--duration-normal) var(--ease-out),
		            box-shadow var(--duration-normal) var(--ease-out);
	}

	.dot.connected {
		background: var(--status-ok);
		box-shadow: 0 0 8px rgba(92, 219, 139, 0.4);
	}

	.dot.error {
		background: var(--status-error);
		box-shadow: 0 0 8px rgba(219, 92, 92, 0.4);
	}

	.dot.connecting {
		background: var(--status-warn);
		animation: pulse 1.5s ease-in-out infinite;
	}

	@keyframes pulse {
		0%, 100% { opacity: 0.4; }
		50% { opacity: 1; }
	}
</style>
