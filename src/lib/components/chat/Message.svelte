<script lang="ts">
	import type { ChatMessage } from '$lib/stores/messages';
	import { marked } from 'marked';
	import DOMPurify from 'dompurify';

	interface Props {
		message: ChatMessage;
	}

	let { message }: Props = $props();

	let renderedContent = $derived(
		message.role === 'assistant'
			? DOMPurify.sanitize(marked.parse(message.content, { breaks: true, gfm: true }) as string, {
					USE_PROFILES: { html: true },
					FORBID_TAGS: ['script', 'style'],
					FORBID_ATTR: ['style', 'onerror', 'onload', 'onclick']
				})
			: message.content
	);

	function formatTime(ts: number): string {
		return new Date(ts).toLocaleTimeString('en-GB', {
			hour: '2-digit',
			minute: '2-digit'
		});
	}
</script>

<div class="message" class:user={message.role === 'user'} class:assistant={message.role === 'assistant'}>
	{#if message.role === 'assistant'}
		<span class="avatar">&gt;_</span>
	{/if}
	<div class="message-body">
		{#if message.role === 'user'}
			<div class="message-content user-content">{message.content}</div>
		{:else}
			<div class="message-content assistant-content">{@html renderedContent}</div>
		{/if}
		<span class="message-time">{formatTime(message.timestamp)}</span>
	</div>
</div>

<style>
	.message {
		display: flex;
		gap: var(--space-3);
		padding: var(--space-3) var(--space-4);
		animation: fadeIn var(--duration-normal) var(--ease-out);
	}

	@keyframes fadeIn {
		from { opacity: 0; transform: translateY(4px); }
		to { opacity: 1; transform: translateY(0); }
	}

	.message.user {
		justify-content: flex-end;
	}

	.avatar {
		flex-shrink: 0;
		font-size: var(--text-md);
		line-height: 1;
		margin-top: 2px;
	}

	.message-body {
		max-width: 72%;
		min-width: 0;
	}

	.message.user .message-body {
		max-width: 70%;
	}

	.message-content {
		font-size: var(--text-base);
		line-height: var(--leading-relaxed);
		word-wrap: break-word;
		overflow-wrap: break-word;
	}

	.user-content {
		background: var(--surface-3);
		padding: var(--space-3) var(--space-4);
		border-radius: var(--radius-md);
		border-bottom-right-radius: var(--radius-sm);
		white-space: pre-wrap;
	}

	.assistant-content {
		color: var(--text-primary);
	}

	/* Markdown styling in assistant messages */
	.assistant-content :global(p) {
		margin-bottom: var(--space-3);
	}

	.assistant-content :global(p:last-child) {
		margin-bottom: 0;
	}

	.assistant-content :global(ul),
	.assistant-content :global(ol) {
		margin: var(--space-2) 0;
		padding-left: var(--space-6);
	}

	.assistant-content :global(li) {
		margin-bottom: var(--space-1);
	}

	.assistant-content :global(strong) {
		color: var(--text-primary);
		font-weight: 600;
	}

	.assistant-content :global(em) {
		color: var(--text-secondary);
		font-style: italic;
	}

	.assistant-content :global(h1),
	.assistant-content :global(h2),
	.assistant-content :global(h3) {
		margin: var(--space-4) 0 var(--space-2);
		color: var(--text-primary);
		font-weight: 600;
	}

	.assistant-content :global(h1) { font-size: var(--text-xl); }
	.assistant-content :global(h2) { font-size: var(--text-lg); }
	.assistant-content :global(h3) { font-size: var(--text-md); }

	.assistant-content :global(blockquote) {
		border-left: 2px solid var(--accent-dim);
		padding-left: var(--space-4);
		margin: var(--space-3) 0;
		color: var(--text-secondary);
	}

	.assistant-content :global(a) {
		color: var(--accent);
		text-decoration: underline;
		text-underline-offset: 2px;
	}

	.assistant-content :global(a:hover) {
		color: var(--accent-bright);
	}

	.assistant-content :global(table) {
		border-collapse: collapse;
		width: 100%;
		margin: var(--space-3) 0;
		font-size: var(--text-sm);
	}

	.assistant-content :global(th),
	.assistant-content :global(td) {
		border: 1px solid var(--border);
		padding: var(--space-2) var(--space-3);
		text-align: left;
	}

	.assistant-content :global(th) {
		background: var(--surface-2);
		font-weight: 600;
	}

	.message-time {
		display: block;
		margin-top: var(--space-1);
		font-size: var(--text-xs);
		color: var(--text-tertiary);
	}

	.message.user .message-time {
		text-align: right;
	}

	@media (max-width: 768px) {
		.message-body,
		.message.user .message-body {
			max-width: 85%;
		}
	}
</style>
