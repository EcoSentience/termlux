<script lang="ts">
	import { currentMode, type Mode } from '$lib/stores/ui';
	import { isStreaming } from '$lib/stores/messages';
	import { usage } from '$lib/stores/usage';

	interface Props {
		onSend: (text: string) => void;
	}

	let { onSend }: Props = $props();

	let text = $state('');
	let textarea: HTMLTextAreaElement;
	let showModeMenu = $state(false);

	const modes: { id: Mode; label: string }[] = [
		{ id: 'status', label: 'Status' },
		{ id: 'admin', label: 'Admin' },
		{ id: 'memory', label: 'Memory' },
		{ id: 'help', label: 'Help' }
	];

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter' && !e.shiftKey) {
			e.preventDefault();
			send();
		}

		// Show mode menu on /
		if (e.key === '/' && text === '') {
			showModeMenu = true;
		} else {
			showModeMenu = false;
		}
	}

	function send() {
		const trimmed = text.trim();
		if (!trimmed || $isStreaming) return;

		// Check for mode commands
		const modeMatch = trimmed.match(/^\/(\w[\w-]*)$/);
		if (modeMatch) {
			const modeId = modeMatch[1] as Mode;
			const valid = modes.find((m) => m.id === modeId);
			if (valid) {
				currentMode.set(modeId);
				text = '';
				autoResize();
				return;
			}
		}

		onSend(trimmed);
		text = '';
		autoResize();
	}

	function selectMode(mode: Mode) {
		currentMode.set(mode);
		text = '';
		showModeMenu = false;
		textarea?.focus();
	}

	function autoResize() {
		if (!textarea) return;
		textarea.style.height = 'auto';
		textarea.style.height = Math.min(textarea.scrollHeight, 200) + 'px';
	}
</script>

<div class="chat-input-wrapper">
	{#if showModeMenu}
		<div class="mode-menu">
			{#each modes as mode}
				<button class="mode-option" onclick={() => selectMode(mode.id)}>
					<span class="mode-cmd">/{mode.id}</span>
					<span class="mode-label">{mode.label}</span>
				</button>
			{/each}
		</div>
	{/if}

	<div class="input-container">
		<textarea
			bind:this={textarea}
			bind:value={text}
			placeholder="Send a message..."
			rows="1"
			oninput={autoResize}
			onkeydown={handleKeydown}
			disabled={$isStreaming}
			class="chat-textarea"
		></textarea>
		<button
			class="send-btn"
			onclick={send}
			disabled={!text.trim() || $isStreaming}
			aria-label="Send message"
		>
			<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
				<line x1="22" y1="2" x2="11" y2="13" />
				<polygon points="22 2 15 22 11 13 2 9 22 2" />
			</svg>
		</button>
	</div>

	<div class="input-meta">
		{#if $currentMode !== 'status'}
			<span class="meta-mode">[{$currentMode}]</span>
		{/if}
		<span class="meta-model">{$usage.currentModel}</span>
		{#if $isStreaming}
			<span class="meta-streaming">Streaming...</span>
		{/if}
	</div>
</div>

<style>
	.chat-input-wrapper {
		position: relative;
		padding: var(--space-3) var(--space-4);
		border-top: 1px solid var(--border);
		background: var(--surface-1);
	}

	.input-container {
		display: flex;
		align-items: flex-end;
		gap: var(--space-2);
		background: var(--surface-2);
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		padding: var(--space-2) var(--space-3);
		transition: border-color var(--duration-fast) var(--ease-out),
		            box-shadow var(--duration-fast) var(--ease-out);
	}

	.input-container:focus-within {
		border-color: var(--accent-dim);
		box-shadow: var(--glow-green);
	}

	.chat-textarea {
		flex: 1;
		border: none;
		background: none;
		padding: var(--space-1) 0;
		font-family: var(--font-mono);
		font-size: var(--text-base);
		color: var(--text-primary);
		line-height: var(--leading-normal);
		resize: none;
		max-height: 200px;
		outline: none;
	}

	.chat-textarea::placeholder {
		color: var(--text-tertiary);
	}

	.chat-textarea:disabled {
		opacity: 0.5;
	}

	.send-btn {
		flex-shrink: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 32px;
		height: 32px;
		border-radius: var(--radius-sm);
		color: var(--accent);
		transition: all var(--duration-fast) var(--ease-out);
	}

	.send-btn:hover:not(:disabled) {
		background: var(--accent-subtle);
	}

	.send-btn:disabled {
		color: var(--text-tertiary);
		cursor: default;
	}

	.input-meta {
		display: flex;
		gap: var(--space-3);
		padding: var(--space-1) var(--space-1) 0;
		font-size: var(--text-xs);
		color: var(--text-tertiary);
	}

	.meta-mode {
		color: var(--accent-dim);
	}

	.meta-streaming {
		color: var(--status-warn);
		animation: pulse 1.5s ease-in-out infinite;
	}

	@keyframes pulse {
		0%, 100% { opacity: 0.5; }
		50% { opacity: 1; }
	}

	/* Mode Menu */
	.mode-menu {
		position: absolute;
		bottom: 100%;
		left: var(--space-4);
		right: var(--space-4);
		background: var(--surface-3);
		border: 1px solid var(--border-active);
		border-radius: var(--radius-md);
		padding: var(--space-1);
		margin-bottom: var(--space-2);
		box-shadow: var(--shadow-lg);
	}

	.mode-option {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		width: 100%;
		padding: var(--space-2) var(--space-3);
		border-radius: var(--radius-sm);
		text-align: left;
		transition: background var(--duration-fast) var(--ease-out);
	}

	.mode-option:hover {
		background: var(--surface-4);
	}

	.mode-cmd {
		font-family: var(--font-mono);
		font-size: var(--text-sm);
		color: var(--accent);
		min-width: 100px;
	}

	.mode-label {
		font-family: var(--font-sans);
		font-size: var(--text-sm);
		color: var(--text-secondary);
	}

	@media (max-width: 768px) {
		.chat-input-wrapper {
			padding: var(--space-2) var(--space-3);
			padding-bottom: calc(var(--space-2) + env(safe-area-inset-bottom, 0px));
		}
	}
</style>
