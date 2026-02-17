// OpenClaw Gateway Protocol Types

export type GatewayMode = 'direct' | 'proxy';

export interface GatewayConfig {
	url: string;
	token: string;
	mode: GatewayMode;
}

// Frame types
export interface RequestFrame {
	type: 'req';
	id: string;
	method: string;
	params?: Record<string, unknown>;
}

export interface ResponseFrame {
	type: 'res';
	id: string;
	ok: boolean;
	payload?: unknown;
	error?: { type: string; message: string };
}

export interface EventFrame {
	type: 'event';
	event: string;
	payload: unknown;
	seq?: number;
	stateVersion?: number;
}

export type Frame = RequestFrame | ResponseFrame | EventFrame;

// Chat completions (OpenAI-compatible)
export interface ChatCompletionRequest {
	model: string;
	messages: Array<{ role: string; content: string }>;
	stream?: boolean;
}

export interface ChatCompletionChunk {
	id: string;
	object: string;
	choices: Array<{
		index: number;
		delta: { content?: string; role?: string };
		finish_reason: string | null;
	}>;
}

// Tools invoke
export interface ToolsInvokeRequest {
	tool: string;
	action?: string;
	args?: Record<string, unknown>;
	sessionKey?: string;
	dryRun?: boolean;
}

export interface ToolsInvokeResponse {
	ok: boolean;
	result?: unknown;
	error?: { type: string; message: string };
}
