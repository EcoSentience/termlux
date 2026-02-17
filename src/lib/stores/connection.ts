import { writable, derived } from 'svelte/store';
import { browser } from '$app/environment';
import type { GatewayMode } from '$lib/gateway/types';

export type ConnectionStatus = 'disconnected' | 'connecting' | 'authenticating' | 'connected' | 'error';

export interface ConnectionState {
	status: ConnectionStatus;
	gatewayUrl: string;
	gatewayMode: GatewayMode;
	token: string;
	rememberToken: boolean;
	error: string | null;
	lastConnected: number | null;
}

const storedMode = (browser ? localStorage.getItem('gateway_mode') : null) as GatewayMode | null;
const gatewayMode: GatewayMode = storedMode === 'proxy' ? 'proxy' : 'direct';
const rememberToken = browser ? localStorage.getItem('gateway_remember_token') === '1' : false;

const initial: ConnectionState = {
	status: 'disconnected',
	gatewayUrl: browser ? localStorage.getItem('gateway_url') || '' : '',
	gatewayMode,
	token: browser && rememberToken ? localStorage.getItem('gateway_token') || '' : '',
	rememberToken,
	error: null,
	lastConnected: null
};

export const connection = writable<ConnectionState>(initial);

export const isConnected = derived(connection, ($c) => $c.status === 'connected');
export const hasCredentials = derived(connection, ($c) => {
	const hasUrl = $c.gatewayMode === 'proxy' ? true : !!$c.gatewayUrl;
	return hasUrl && !!$c.token;
});

export function saveCredentials(
	url: string,
	token: string,
	options: { gatewayMode: GatewayMode; rememberToken: boolean }
) {
	if (browser) {
		localStorage.setItem('gateway_url', url);
		localStorage.setItem('gateway_mode', options.gatewayMode);
		localStorage.setItem('gateway_remember_token', options.rememberToken ? '1' : '0');
		if (options.rememberToken) {
			localStorage.setItem('gateway_token', token);
		} else {
			localStorage.removeItem('gateway_token');
		}
	}
	connection.update((c) => ({
		...c,
		gatewayUrl: url,
		token,
		gatewayMode: options.gatewayMode,
		rememberToken: options.rememberToken
	}));
}

export function clearCredentials() {
	if (browser) {
		localStorage.removeItem('gateway_url');
		localStorage.removeItem('gateway_mode');
		localStorage.removeItem('gateway_remember_token');
		localStorage.removeItem('gateway_token');
	}
	connection.update((c) => ({
		...c,
		gatewayUrl: '',
		gatewayMode: 'direct',
		token: '',
		rememberToken: false,
		status: 'disconnected',
		error: null
	}));
}
