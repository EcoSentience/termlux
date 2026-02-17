import type { GatewayConfig, ChatCompletionChunk, ToolsInvokeRequest, ToolsInvokeResponse } from './types';

/**
 * Resolve the base URL for gateway API calls.
 * Proxy mode: uses /gateway and relies on reverse proxy configuration.
 * Direct mode: calls the configured gateway URL directly.
 */
function resolveBaseUrl(config: GatewayConfig): string {
	if (config.mode === 'proxy') {
		return '/gateway';
	}
	return config.url.replace(/\/+$/, '');
}

/**
 * Build auth headers.
 */
function authHeaders(config: GatewayConfig): Record<string, string> {
	return {
		'Content-Type': 'application/json',
		Authorization: `Bearer ${config.token}`
	};
}

/**
 * Stream chat completions from the OpenAI-compatible endpoint.
 * Yields content deltas as they arrive via SSE.
 */
export async function* streamChat(
	config: GatewayConfig,
	messages: Array<{ role: string; content: string }>,
	options: {
		agentId?: string;
		sessionKey?: string;
		model?: string;
	} = {}
): AsyncGenerator<string> {
	const base = resolveBaseUrl(config);
	const url = `${base}/v1/chat/completions`;

	const headers = authHeaders(config);

	if (options.agentId) {
		headers['x-openclaw-agent-id'] = options.agentId;
	}
	if (options.sessionKey) {
		headers['x-openclaw-session-key'] = options.sessionKey;
	}

	const body = JSON.stringify({
		model: options.model || 'openclaw:main',
		messages,
		stream: true
	});

	const response = await fetch(url, {
		method: 'POST',
		headers,
		body
	});

	if (!response.ok) {
		const text = await response.text();
		throw new Error(`Gateway error ${response.status}: ${text}`);
	}

	if (!response.body) {
		throw new Error('No response body');
	}

	const reader = response.body.getReader();
	const decoder = new TextDecoder();
	let buffer = '';

	try {
		while (true) {
			const { done, value } = await reader.read();
			if (done) break;

			buffer += decoder.decode(value, { stream: true });
			const lines = buffer.split('\n');
			buffer = lines.pop() || '';

			for (const line of lines) {
				const trimmed = line.trim();
				if (!trimmed || !trimmed.startsWith('data: ')) continue;

				const data = trimmed.slice(6);
				if (data === '[DONE]') return;

				try {
					const chunk: ChatCompletionChunk = JSON.parse(data);
					const content = chunk.choices?.[0]?.delta?.content;
					if (content) yield content;
				} catch {
					// Skip malformed chunks
				}
			}
		}
	} finally {
		reader.releaseLock();
	}
}

/**
 * Invoke a tool via the Gateway HTTP API.
 */
export async function invokeTools(
	config: GatewayConfig,
	request: ToolsInvokeRequest
): Promise<ToolsInvokeResponse> {
	const base = resolveBaseUrl(config);
	const url = `${base}/tools/invoke`;

	const response = await fetch(url, {
		method: 'POST',
		headers: authHeaders(config),
		body: JSON.stringify(request)
	});

	if (!response.ok) {
		const text = await response.text();
		throw new Error(`Tools invoke error ${response.status}: ${text}`);
	}

	return response.json();
}

/**
 * Non-streaming chat completion (single response).
 */
export async function chat(
	config: GatewayConfig,
	messages: Array<{ role: string; content: string }>,
	options: {
		agentId?: string;
		sessionKey?: string;
		model?: string;
	} = {}
): Promise<string> {
	const base = resolveBaseUrl(config);
	const url = `${base}/v1/chat/completions`;

	const headers = authHeaders(config);

	if (options.agentId) {
		headers['x-openclaw-agent-id'] = options.agentId;
	}
	if (options.sessionKey) {
		headers['x-openclaw-session-key'] = options.sessionKey;
	}

	const response = await fetch(url, {
		method: 'POST',
		headers,
		body: JSON.stringify({
			model: options.model || 'openclaw:main',
			messages,
			stream: false
		})
	});

	if (!response.ok) {
		throw new Error(`Gateway error ${response.status}`);
	}

	const data = await response.json();
	return data.choices?.[0]?.message?.content || '';
}

/**
 * Test the gateway connection. Returns true if reachable and authenticated.
 */
export async function testGatewayConnection(config: GatewayConfig): Promise<{ ok: boolean; error?: string }> {
	try {
		const base = resolveBaseUrl(config);
		// Use /tools/invoke with a harmless echo call to test auth + connectivity
		const response = await fetch(`${base}/tools/invoke`, {
			method: 'POST',
			headers: authHeaders(config),
			body: JSON.stringify({
				tool: 'echo',
				args: { text: 'ping' }
			}),
			signal: AbortSignal.timeout(15000)
		});

		if (response.ok) {
			return { ok: true };
		} else if (response.status === 401) {
			return { ok: false, error: 'Authentication failed. Check your token.' };
		} else {
			// Even a 4xx/5xx that isn't 401 means we reached the gateway and auth passed
			const text = await response.text().catch(() => '');
			// If it's a "tool not found" type error, auth still worked
			if (response.status === 400 || response.status === 404) {
				return { ok: true };
			}
			return { ok: false, error: `Gateway returned ${response.status}: ${text}` };
		}
	} catch (e) {
		if (e instanceof Error && e.name === 'TimeoutError') {
			return { ok: false, error: 'Connection timed out. Is the gateway reachable?' };
		}
		return { ok: false, error: e instanceof Error ? e.message : 'Connection failed' };
	}
}
