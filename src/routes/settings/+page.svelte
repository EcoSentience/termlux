<script lang="ts">
	import { connection, saveCredentials, clearCredentials, hasCredentials } from '$lib/stores/connection';
	import { testGatewayConnection } from '$lib/gateway/http';
	import { connectGateway, disconnectGateway } from '$lib/gateway/index';
	import { fontScale, increaseFontSize, decreaseFontSize } from '$lib/stores/ui';
	import { fileToolSettings, saveFileToolSettings, resetFileToolSettings } from '$lib/stores/fileTools';
	import type { GatewayMode } from '$lib/gateway/types';

	let gatewayMode = $state<GatewayMode>($connection.gatewayMode || 'direct');
	let url = $state($connection.gatewayUrl || '');
	let token = $state($connection.token);
	let rememberToken = $state($connection.rememberToken);
	let toolName = $state($fileToolSettings.toolName);
	let listAction = $state($fileToolSettings.listAction);
	let readAction = $state($fileToolSettings.readAction);
	let testing = $state(false);
	let testResult = $state<'success' | 'error' | null>(null);
	let testError = $state('');

	function validateConnectionInput(): string | null {
		if (!token.trim()) return 'Bearer token is required.';
		if (gatewayMode === 'direct') {
			if (!url.trim()) return 'Gateway URL is required in Direct mode.';
			if (!/^https?:\/\//i.test(url.trim())) {
				return 'Gateway URL must start with http:// or https://.';
			}
		}
		return null;
	}

	function saveAllSettings() {
		saveCredentials(url.trim(), token.trim(), { gatewayMode, rememberToken });
		saveFileToolSettings({
			toolName: toolName.trim() || 'files',
			listAction: listAction.trim() || 'list',
			readAction: readAction.trim() || 'read'
		});
	}

	async function testConnection() {
		const validationError = validateConnectionInput();
		if (validationError) {
			testResult = 'error';
			testError = validationError;
			return;
		}

		testing = true;
		testResult = null;
		testError = '';

		saveAllSettings();

		const result = await testGatewayConnection({
			url: url.trim(),
			token: token.trim(),
			mode: gatewayMode
		});

		if (result.ok) {
			testResult = 'success';
			await connectGateway();
		} else {
			testResult = 'error';
			testError = result.error || 'Connection failed';
		}

		testing = false;
	}

	function handleSave() {
		const validationError = validateConnectionInput();
		if (validationError) {
			testResult = 'error';
			testError = validationError;
			return;
		}

		testResult = null;
		testError = '';
		saveAllSettings();
	}

	function handleResetToolSettings() {
		resetFileToolSettings();
		toolName = 'files';
		listAction = 'list';
		readAction = 'read';
	}

	function handleClear() {
		disconnectGateway();
		clearCredentials();
		url = '';
		token = '';
		gatewayMode = 'direct';
		rememberToken = false;
		testResult = null;
		testError = '';
	}
</script>

<svelte:head>
	<title>Settings - termlux</title>
</svelte:head>

<div class="settings-page">
	<div class="settings-container">
		<h1 class="settings-title">Settings</h1>

		<section class="settings-section">
			<h2 class="section-title">Gateway Connection</h2>
			<p class="section-desc">Connect termlux to your OpenClaw gateway.</p>

			<div class="field">
				<label for="gateway-mode" class="field-label">Connection Mode</label>
				<select id="gateway-mode" bind:value={gatewayMode} class="field-input">
					<option value="direct">Direct URL</option>
					<option value="proxy">Proxy /gateway</option>
				</select>
				<span class="field-hint">
					{#if gatewayMode === 'proxy'}
						Use a local reverse proxy and keep browser requests same-origin.
					{:else}
						Connect directly to the gateway URL from this browser.
					{/if}
				</span>
			</div>

			<div class="field">
				<label for="gateway-url" class="field-label">Gateway URL</label>
				<input
					id="gateway-url"
					type="text"
					bind:value={url}
					placeholder="http://your-host:18789"
					class="field-input"
					disabled={gatewayMode === 'proxy'}
				/>
				<span class="field-hint">
					{#if gatewayMode === 'proxy'}
						Not used in Proxy mode.
					{:else}
						Include protocol and port, for example `http://your-host:18789`.
					{/if}
				</span>
			</div>

			<div class="field">
				<label for="gateway-token" class="field-label">Bearer Token</label>
				<input
					id="gateway-token"
					type="password"
					bind:value={token}
					placeholder="your-gateway-auth-token"
					class="field-input"
				/>
				<span class="field-hint">From `gateway.auth.token` in your gateway config.</span>
			</div>

			<div class="field remember-token-field">
				<label class="checkbox-label" for="remember-token">
					<input id="remember-token" type="checkbox" bind:checked={rememberToken} />
					<span>Remember token on this device</span>
				</label>
				<span class="field-hint">Unchecked by default for safer shared/local machine use.</span>
			</div>

			<div class="field-actions">
				<button class="btn btn-primary" onclick={testConnection} disabled={testing || !token || (gatewayMode === 'direct' && !url)}>
					{testing ? 'Testing...' : 'Test & Save'}
				</button>
				<button class="btn btn-secondary" onclick={handleSave} disabled={!token || (gatewayMode === 'direct' && !url)}>
					Save
				</button>
				{#if $hasCredentials}
					<button class="btn btn-danger" onclick={handleClear}>Clear</button>
				{/if}
			</div>

			{#if testResult === 'success'}
				<div class="test-result success">Connected successfully.</div>
			{:else if testResult === 'error'}
				<div class="test-result error">{testError}</div>
			{/if}
		</section>

		<section class="settings-section">
			<h2 class="section-title">File Tools (Advanced)</h2>
			<p class="section-desc">Configure the tool/action names termlux uses for read-only file listing and reading.</p>

			<div class="field-grid">
				<div class="field">
					<label for="tool-name" class="field-label">Tool Name</label>
					<input id="tool-name" type="text" bind:value={toolName} class="field-input" placeholder="files" />
				</div>
				<div class="field">
					<label for="list-action" class="field-label">List Action</label>
					<input id="list-action" type="text" bind:value={listAction} class="field-input" placeholder="list" />
				</div>
				<div class="field">
					<label for="read-action" class="field-label">Read Action</label>
					<input id="read-action" type="text" bind:value={readAction} class="field-input" placeholder="read" />
				</div>
			</div>

			<div class="field-actions">
				<button class="btn btn-secondary" onclick={handleResetToolSettings}>Reset Defaults</button>
			</div>
		</section>

		<section class="settings-section">
			<h2 class="section-title">Display</h2>

			<div class="field">
				<span class="field-label" id="font-scale-label">Font Scale</span>
				<div class="font-scale-control">
					<button class="btn btn-secondary" onclick={decreaseFontSize}>-</button>
					<span class="font-scale-value">{Math.round($fontScale * 100)}%</span>
					<button class="btn btn-secondary" onclick={increaseFontSize}>+</button>
				</div>
				<span class="field-hint">Also available via Ctrl+/Ctrl-</span>
			</div>
		</section>

		<section class="settings-section">
			<h2 class="section-title">About</h2>
			<div class="about-info">
				<span>termlux v0.1.0</span>
				<span class="text-tertiary">Terminal Luxe interface for OpenClaw</span>
			</div>
		</section>
	</div>
</div>

<style>
	.settings-page {
		height: 100%;
		overflow-y: auto;
		padding: var(--space-8);
	}

	.settings-container {
		max-width: 620px;
		margin: 0 auto;
	}

	.settings-title {
		font-family: var(--font-mono);
		font-size: var(--text-xl);
		font-weight: 600;
		color: var(--text-primary);
		margin-bottom: var(--space-8);
	}

	.settings-section {
		margin-bottom: var(--space-10);
	}

	.section-title {
		font-family: var(--font-mono);
		font-size: var(--text-md);
		font-weight: 600;
		color: var(--text-primary);
		margin-bottom: var(--space-2);
	}

	.section-desc {
		font-family: var(--font-sans);
		font-size: var(--text-sm);
		color: var(--text-tertiary);
		margin-bottom: var(--space-5);
	}

	.field {
		margin-bottom: var(--space-4);
	}

	.field-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
		gap: var(--space-3);
	}

	.field-label {
		display: block;
		font-size: var(--text-sm);
		font-weight: 500;
		color: var(--text-secondary);
		margin-bottom: var(--space-1);
	}

	.field-input {
		width: 100%;
		padding: var(--space-2) var(--space-3);
		font-size: var(--text-base);
	}

	.field-hint {
		display: block;
		margin-top: var(--space-1);
		font-size: var(--text-xs);
		color: var(--text-tertiary);
	}

	.remember-token-field {
		margin-top: var(--space-3);
	}

	.checkbox-label {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		font-size: var(--text-sm);
		color: var(--text-secondary);
	}

	.field-actions {
		display: flex;
		gap: var(--space-2);
		margin-top: var(--space-4);
		flex-wrap: wrap;
	}

	.btn {
		padding: var(--space-2) var(--space-4);
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		font-weight: 500;
		border-radius: var(--radius-md);
		transition: all var(--duration-fast) var(--ease-out);
	}

	.btn:disabled {
		opacity: 0.5;
		cursor: default;
	}

	.btn-primary {
		background: var(--accent);
		color: var(--text-inverse);
		border: 1px solid var(--accent);
	}

	.btn-primary:hover:not(:disabled) {
		background: var(--accent-bright);
		box-shadow: var(--glow-green);
	}

	.btn-secondary {
		background: var(--surface-3);
		color: var(--text-secondary);
		border: 1px solid var(--border-active);
	}

	.btn-secondary:hover:not(:disabled) {
		background: var(--surface-4);
		color: var(--text-primary);
	}

	.btn-danger {
		background: none;
		color: var(--status-error);
		border: 1px solid transparent;
	}

	.btn-danger:hover:not(:disabled) {
		border-color: var(--status-error);
	}

	.test-result {
		margin-top: var(--space-3);
		padding: var(--space-2) var(--space-3);
		border-radius: var(--radius-sm);
		font-size: var(--text-sm);
	}

	.test-result.success {
		color: var(--status-ok);
		background: rgba(92, 219, 139, 0.08);
		border: 1px solid rgba(92, 219, 139, 0.2);
	}

	.test-result.error {
		color: var(--status-error);
		background: rgba(219, 92, 92, 0.08);
		border: 1px solid rgba(219, 92, 92, 0.2);
	}

	.font-scale-control {
		display: flex;
		align-items: center;
		gap: var(--space-2);
	}

	.font-scale-value {
		min-width: 60px;
		text-align: center;
		font-family: var(--font-mono);
		color: var(--text-primary);
	}

	.about-info {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		color: var(--text-secondary);
	}

	.text-tertiary {
		color: var(--text-tertiary);
	}
</style>
