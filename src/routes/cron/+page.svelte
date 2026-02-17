<script lang="ts">
	import { cronJobs } from '$lib/stores/cron';

	function formatTimeAgo(ts?: number): string {
		if (!ts) return 'Never';
		const diff = Date.now() - ts;
		if (diff < 60_000) return 'just now';
		if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
		if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`;
		return `${Math.floor(diff / 86_400_000)}d ago`;
	}
</script>

<svelte:head>
	<title>Cron - termlux</title>
</svelte:head>

<div class="cron-page">
	<div class="cron-header">
		<h1 class="cron-title">Cron Jobs</h1>
		<span class="job-count">{$cronJobs.length} total</span>
	</div>

	{#if $cronJobs.length === 0}
		<div class="empty-state">
			<p class="empty-title">No cron jobs found.</p>
			<p class="empty-subtitle">Cron jobs from your agent will appear here.</p>
		</div>
	{:else}
		<div class="cron-grid">
			{#each $cronJobs as job (job.id)}
				<div class="cron-card" class:disabled={!job.enabled}>
					<div class="card-header">
						<div class="card-title-row">
							<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="card-icon">
								<circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
							</svg>
							<span class="card-name">{job.name}</span>
							<span class="card-status-dot" class:ok={job.lastRun?.status === 'ok'} class:error={job.lastRun?.status === 'error'}></span>
						</div>
						<div class="card-meta">
							<span class="card-schedule">{job.scheduleHuman}</span>
							{#if job.model}
								<span class="card-sep">|</span>
								<span class="card-model">{job.model.replace('openclaw:', '')}</span>
							{/if}
						</div>
					</div>

					{#if job.prompt}
						<div class="card-body">
							<p class="card-prompt">{job.prompt}</p>
						</div>
					{/if}

					<div class="card-footer">
						<span class="card-status">{job.enabled ? 'Enabled' : 'Disabled'}</span>
						<span class="card-last-run">Last run: {formatTimeAgo(job.lastRun?.time)}</span>
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>

<style>
	.cron-page {
		height: 100%;
		overflow-y: auto;
		padding: var(--space-6);
	}

	.cron-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: var(--space-6);
	}

	.cron-title {
		font-family: var(--font-mono);
		font-size: var(--text-lg);
		font-weight: 600;
		color: var(--text-primary);
	}

	.job-count {
		font-family: var(--font-mono);
		font-size: var(--text-xs);
		color: var(--text-tertiary);
	}

	.empty-state {
		background: var(--surface-2);
		border: 1px dashed var(--border-active);
		border-radius: var(--radius-lg);
		padding: var(--space-8);
		text-align: center;
	}

	.empty-title {
		font-family: var(--font-mono);
		font-size: var(--text-md);
		color: var(--text-primary);
		margin-bottom: var(--space-2);
	}

	.empty-subtitle {
		font-size: var(--text-sm);
		color: var(--text-tertiary);
	}

	.cron-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
		gap: var(--space-4);
	}

	.cron-card {
		background: var(--surface-2);
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		padding: var(--space-4);
		transition: border-color var(--duration-fast) var(--ease-out);
	}

	.cron-card:hover {
		border-color: var(--border-active);
	}

	.cron-card.disabled {
		opacity: 0.6;
	}

	.card-header {
		margin-bottom: var(--space-3);
	}

	.card-title-row {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		margin-bottom: var(--space-1);
	}

	.card-icon {
		color: var(--amber);
	}

	.card-name {
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		font-weight: 600;
		color: var(--text-primary);
		flex: 1;
	}

	.card-status-dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--text-tertiary);
	}

	.card-status-dot.ok {
		background: var(--status-ok);
	}

	.card-status-dot.error {
		background: var(--status-error);
	}

	.card-meta {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		font-size: var(--text-xs);
		color: var(--text-tertiary);
	}

	.card-sep {
		color: var(--surface-4);
	}

	.card-model {
		color: var(--status-info);
	}

	.card-prompt {
		font-size: var(--text-xs);
		color: var(--text-secondary);
		line-height: var(--leading-normal);
		display: -webkit-box;
		line-clamp: 2;
		-webkit-line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}

	.card-footer {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding-top: var(--space-3);
		margin-top: var(--space-3);
		border-top: 1px solid var(--border);
		font-size: var(--text-xs);
	}

	.card-status {
		color: var(--text-secondary);
	}

	.card-last-run {
		color: var(--text-tertiary);
	}

	@media (max-width: 768px) {
		.cron-page {
			padding: var(--space-4);
		}

		.cron-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
