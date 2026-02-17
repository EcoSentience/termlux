/**
 * Device identity management using Ed25519 keys.
 * Uses @noble/ed25519 for key generation and signing (matches OpenClaw Control UI).
 * Keys are stored as base64url, persisted in localStorage for device continuity.
 */

import * as ed from '@noble/ed25519';

const STORAGE_KEY = 'openclaw_device_identity';

interface DeviceIdentity {
	version: 2;
	deviceId: string;
	publicKey: string; // base64url
	privateKey: string; // base64url
	createdAtMs: number;
}

/**
 * Encode bytes to base64url (no padding).
 */
function toBase64url(bytes: Uint8Array): string {
	return btoa(String.fromCharCode(...bytes))
		.replaceAll('+', '-')
		.replaceAll('/', '_')
		.replace(/=+$/g, '');
}

/**
 * Decode base64url string to Uint8Array.
 */
function fromBase64url(str: string): Uint8Array {
	// Restore standard base64
	const base64 = str.replaceAll('-', '+').replaceAll('_', '/');
	const binary = atob(base64);
	const bytes = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i++) {
		bytes[i] = binary.charCodeAt(i);
	}
	return bytes;
}

/**
 * Convert bytes to hex string.
 */
function toHex(bytes: Uint8Array): string {
	return Array.from(bytes)
		.map((b) => b.toString(16).padStart(2, '0'))
		.join('');
}

/**
 * Derive device ID from the public key (SHA-256 hash, first 16 hex chars).
 */
async function deriveDeviceId(publicKeyBase64url: string): Promise<string> {
	const keyBytes = fromBase64url(publicKeyBase64url);
	const hash = await crypto.subtle.digest('SHA-256', keyBytes.slice().buffer as ArrayBuffer);
	return toHex(new Uint8Array(hash));
}

/**
 * Generate a new Ed25519 key pair using @noble/ed25519.
 */
async function generateKeyPair(): Promise<{ publicKey: string; privateKey: string }> {
	const privateKeyBytes = ed.utils.randomSecretKey();
	const publicKeyBytes = await ed.getPublicKeyAsync(privateKeyBytes);

	return {
		publicKey: toBase64url(publicKeyBytes),
		privateKey: toBase64url(privateKeyBytes)
	};
}

/**
 * Sign a message with the private key using @noble/ed25519.
 */
async function sign(privateKeyBase64url: string, message: string): Promise<string> {
	const privateKeyBytes = fromBase64url(privateKeyBase64url);
	const messageBytes = new TextEncoder().encode(message);
	const signatureBytes = await ed.signAsync(messageBytes, privateKeyBytes);
	return toBase64url(signatureBytes);
}

/**
 * Get or create the device identity.
 */
export async function getDeviceIdentity(): Promise<{
	deviceId: string;
	publicKey: string;
	privateKey: string;
}> {
	try {
		const stored = localStorage.getItem(STORAGE_KEY);
		if (stored) {
			const identity: DeviceIdentity = JSON.parse(stored);
			if (
				identity?.version === 2 &&
				typeof identity.deviceId === 'string' &&
				typeof identity.publicKey === 'string' &&
				typeof identity.privateKey === 'string'
			) {
				// Verify device ID matches public key
				const derivedId = await deriveDeviceId(identity.publicKey);
				if (derivedId !== identity.deviceId) {
					identity.deviceId = derivedId;
					localStorage.setItem(STORAGE_KEY, JSON.stringify(identity));
				}
				return {
					deviceId: identity.deviceId,
					publicKey: identity.publicKey,
					privateKey: identity.privateKey
				};
			}
		}
	} catch {
		// Generate new identity
	}

	const keyPair = await generateKeyPair();
	const deviceId = await deriveDeviceId(keyPair.publicKey);

	const identity: DeviceIdentity = {
		version: 2,
		deviceId,
		publicKey: keyPair.publicKey,
		privateKey: keyPair.privateKey,
		createdAtMs: Date.now()
	};

	localStorage.setItem(STORAGE_KEY, JSON.stringify(identity));

	return {
		deviceId: identity.deviceId,
		publicKey: identity.publicKey,
		privateKey: identity.privateKey
	};
}

/**
 * Build the signed device block for the connect request.
 * The sign payload is a pipe-delimited string matching OpenClaw's format:
 * v2|deviceId|clientId|clientMode|role|scopes|signedAtMs|token|nonce
 */
export async function buildSignedDevice(
	params: {
		nonce: string;
		token: string | null;
		clientId: string;
		clientMode: string;
		role: string;
		scopes: string[];
	}
): Promise<{
	id: string;
	publicKey: string;
	signature: string;
	signedAt: number;
	nonce: string;
}> {
	const identity = await getDeviceIdentity();
	const signedAt = Date.now();

	// Build pipe-delimited sign payload matching OpenClaw protocol
	const parts = [
		'v2',
		identity.deviceId,
		params.clientId,
		params.clientMode,
		params.role,
		params.scopes.join(','),
		String(signedAt),
		params.token ?? '',
		params.nonce
	];
	const signPayload = parts.join('|');

	const signature = await sign(identity.privateKey, signPayload);

	return {
		id: identity.deviceId,
		publicKey: identity.publicKey,
		signature,
		signedAt,
		nonce: params.nonce
	};
}
