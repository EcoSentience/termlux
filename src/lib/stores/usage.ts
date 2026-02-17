import { writable } from 'svelte/store';

export interface UsageData {
	sessionTokens: number;
	totalTokens30d: number;
	cost30d: number;
	mcpUsed: number;
	mcpQuota: number;
	currentModel: string;
	modelBreakdown: Record<string, { tokens: number; cost: number }>;
}

const initial: UsageData = {
	sessionTokens: 0,
	totalTokens30d: 0,
	cost30d: 0,
	mcpUsed: 0,
	mcpQuota: 1000,
	currentModel: 'GLM-4.7',
	modelBreakdown: {}
};

export const usage = writable<UsageData>(initial);

export function formatTokens(n: number): string {
	if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
	if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
	return String(n);
}

export function formatCost(n: number): string {
	if (n < 0.01) return `$${n.toFixed(4)}`;
	return `$${n.toFixed(2)}`;
}
