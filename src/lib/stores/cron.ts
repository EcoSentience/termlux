import { writable, derived } from 'svelte/store';

export interface CronJob {
	id: string;
	name: string;
	schedule: string;
	scheduleHuman: string;
	enabled: boolean;
	model: string;
	sessionTarget: string;
	prompt: string;
	lastRun?: {
		time: number;
		status: 'ok' | 'error' | 'timeout';
		duration?: number;
	};
	nextRun?: number;
}

export interface CronRun {
	id: string;
	jobId: string;
	startTime: number;
	endTime?: number;
	status: 'running' | 'ok' | 'error' | 'timeout';
	output?: string;
}

export const cronJobs = writable<CronJob[]>([]);
export const cronRuns = writable<CronRun[]>([]);
export const selectedCronJob = writable<string | null>(null);

export const enabledJobs = derived(cronJobs, ($jobs) => $jobs.filter((j) => j.enabled));
export const disabledJobs = derived(cronJobs, ($jobs) => $jobs.filter((j) => !j.enabled));
