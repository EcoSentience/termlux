<script lang="ts">
	import { usage, formatTokens, formatCost } from '$lib/stores/usage';

	// Sample data for initial display
	const sampleBreakdown = [
		{ model: 'GLM-4.7-Flash', tokens: 12_000_000, cost: 0, pct: 35 },
		{ model: 'GLM-4.7', tokens: 18_000_000, cost: 14.40, pct: 52 },
		{ model: 'GLM-5', tokens: 4_500_000, cost: 5.40, pct: 13 }
	];
</script>

<svelte:head>
	<title>Usage - termlux</title>
</svelte:head>

<div class="usage-page">
	<h1 class="page-title">Usage Dashboard</h1>

	<div class="stats-grid">
		<div class="stat-card">
			<span class="stat-label">30-Day Tokens</span>
			<span class="stat-value">{formatTokens($usage.totalTokens30d || 34_500_000)}</span>
		</div>
		<div class="stat-card">
			<span class="stat-label">30-Day Cost</span>
			<span class="stat-value">{formatCost($usage.cost30d || 19.80)}</span>
		</div>
		<div class="stat-card">
			<span class="stat-label">MCP Quota</span>
			<span class="stat-value">{$usage.mcpUsed || 45} <span class="stat-unit">/ {$usage.mcpQuota}</span></span>
		</div>
		<div class="stat-card">
			<span class="stat-label">Current Model</span>
			<span class="stat-value accent">{$usage.currentModel}</span>
		</div>
	</div>

	<!-- Model Breakdown -->
	<section class="section">
		<h2 class="section-title">Model Breakdown</h2>
		<div class="breakdown">
			{#each sampleBreakdown as item}
				<div class="breakdown-row">
					<div class="breakdown-info">
						<span class="breakdown-model">{item.model}</span>
						<span class="breakdown-tokens">{formatTokens(item.tokens)}</span>
						<span class="breakdown-cost">{formatCost(item.cost)}</span>
					</div>
					<div class="breakdown-bar-track">
						<div class="breakdown-bar" style="width: {item.pct}%"></div>
					</div>
				</div>
			{/each}
		</div>
	</section>

	<!-- MCP Quota -->
	<section class="section">
		<h2 class="section-title">MCP Tool Quota</h2>
		<div class="quota-bar-track">
			<div class="quota-bar" style="width: {(($usage.mcpUsed || 45) / $usage.mcpQuota) * 100}%"></div>
		</div>
		<div class="quota-labels">
			<span>{$usage.mcpUsed || 45} used</span>
			<span>{$usage.mcpQuota - ($usage.mcpUsed || 45)} remaining</span>
		</div>
	</section>
</div>

<style>
	.usage-page {
		height: 100%;
		overflow-y: auto;
		padding: var(--space-6);
		max-width: 800px;
	}

	.page-title {
		font-family: var(--font-mono);
		font-size: var(--text-lg);
		font-weight: 600;
		color: var(--text-primary);
		margin-bottom: var(--space-6);
	}

	.stats-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
		gap: var(--space-3);
		margin-bottom: var(--space-8);
	}

	.stat-card {
		background: var(--surface-2);
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		padding: var(--space-4);
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
	}

	.stat-label {
		font-family: var(--font-sans);
		font-size: var(--text-xs);
		color: var(--text-tertiary);
		text-transform: uppercase;
		letter-spacing: 0.06em;
	}

	.stat-value {
		font-family: var(--font-mono);
		font-size: var(--text-xl);
		font-weight: 600;
		color: var(--text-primary);
	}

	.stat-value.accent { color: var(--accent); }
	.stat-unit { font-size: var(--text-sm); color: var(--text-tertiary); font-weight: 400; }

	.section {
		margin-bottom: var(--space-8);
	}

	.section-title {
		font-family: var(--font-mono);
		font-size: var(--text-md);
		font-weight: 600;
		color: var(--text-primary);
		margin-bottom: var(--space-4);
	}

	.breakdown {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
	}

	.breakdown-row {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
	}

	.breakdown-info {
		display: flex;
		align-items: center;
		gap: var(--space-4);
		font-size: var(--text-sm);
	}

	.breakdown-model {
		color: var(--text-primary);
		font-weight: 500;
		min-width: 140px;
	}

	.breakdown-tokens { color: var(--text-secondary); }
	.breakdown-cost { color: var(--text-tertiary); margin-left: auto; }

	.breakdown-bar-track {
		height: 4px;
		background: var(--surface-3);
		border-radius: 2px;
		overflow: hidden;
	}

	.breakdown-bar {
		height: 100%;
		background: var(--accent);
		border-radius: 2px;
		transition: width var(--duration-slow) var(--ease-out);
	}

	.quota-bar-track {
		height: 8px;
		background: var(--surface-3);
		border-radius: 4px;
		overflow: hidden;
		margin-bottom: var(--space-2);
	}

	.quota-bar {
		height: 100%;
		background: linear-gradient(90deg, var(--accent), var(--amber));
		border-radius: 4px;
		transition: width var(--duration-slow) var(--ease-out);
	}

	.quota-labels {
		display: flex;
		justify-content: space-between;
		font-size: var(--text-xs);
		color: var(--text-tertiary);
	}

	@media (max-width: 768px) {
		.usage-page { padding: var(--space-4); }
		.stats-grid { grid-template-columns: repeat(2, 1fr); }
	}
</style>
