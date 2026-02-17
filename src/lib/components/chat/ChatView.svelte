<script lang="ts">
	import { get } from 'svelte/store';
	import { currentMessages, addMessage, isStreaming, streamingContent, messagesBySession, type ChatMessage } from '$lib/stores/messages';
	import { activeSessionKey, sessions, type Session } from '$lib/stores/sessions';
	import { connection, hasCredentials } from '$lib/stores/connection';
	import { sendChatMessage, loadChatHistory, getClient } from '$lib/gateway/index';
	import Message from './Message.svelte';
	import ChatInput from './ChatInput.svelte';
	import { tick } from 'svelte';

	let messageListEl = $state<HTMLDivElement>();
	let shouldAutoScroll = $state(true);

	// Auto-scroll when new messages arrive
	$effect(() => {
		if ($currentMessages.length || $streamingContent) {
			if (shouldAutoScroll) {
				tick().then(() => {
					messageListEl?.scrollTo({ top: messageListEl.scrollHeight, behavior: 'smooth' });
				});
			}
		}
	});

	// Load chat history when session changes
	$effect(() => {
		const key = $activeSessionKey;
		if (key && getClient()) {
			const existing = get(messagesBySession).get(key);
			if (!existing || existing.length === 0) {
				loadChatHistory(key).then((msgs) => {
					if (msgs.length > 0) {
						messagesBySession.update((map) => {
							map.set(key, msgs);
							return new Map(map);
						});
					}
				});
			}
		}
	});

	function handleScroll() {
		if (!messageListEl) return;
		const { scrollTop, scrollHeight, clientHeight } = messageListEl;
		shouldAutoScroll = scrollHeight - scrollTop - clientHeight < 100;
	}

	function createSession(firstMessage: string): string {
		const key = `agent:main:${Date.now()}`;
		const name = firstMessage.length > 40 ? firstMessage.slice(0, 40) + '...' : firstMessage;
		const session: Session = {
			key,
			name,
			lastMessage: firstMessage,
			lastMessageTime: Date.now(),
			tokenCount: 0,
			model: 'openclaw:main',
			type: 'chat',
			active: true
		};
		sessions.update((s) => [session, ...s]);
		activeSessionKey.set(key);
		return key;
	}

	async function handleSend(text: string) {
		let sessionKey = get(activeSessionKey);

		// Auto-create session on first message
		if (!sessionKey) {
			sessionKey = createSession(text);
		}

		const conn = get(connection);
		if (!conn.token) return;
		if (conn.gatewayMode === 'direct' && !conn.gatewayUrl) return;

		// Add user message to local store
		const userMsg: ChatMessage = {
			id: `msg-${Date.now()}`,
			role: 'user',
			content: text,
			timestamp: Date.now()
		};
		addMessage(sessionKey, userMsg);

		// Add placeholder assistant message (will be updated by chat events)
		const assistantMsg: ChatMessage = {
			id: `msg-${Date.now()}-reply`,
			role: 'assistant',
			content: '',
			timestamp: Date.now()
		};
		addMessage(sessionKey, assistantMsg);

		// Send via WebSocket — streaming response comes back through chat events
		isStreaming.set(true);
		streamingContent.set('');

		const result = await sendChatMessage(sessionKey, text);

		if (!result) {
			// Send failed
			isStreaming.set(false);
			messagesBySession.update((map) => {
				const msgs = map.get(sessionKey) || [];
				const lastIdx = msgs.length - 1;
				if (lastIdx >= 0 && msgs[lastIdx].id === assistantMsg.id) {
					msgs[lastIdx] = {
						...msgs[lastIdx],
						content: '*Failed to send message. Check your connection.*'
					};
					map.set(sessionKey, [...msgs]);
				}
				return new Map(map);
			});
		}
		// If result is truthy, the gateway accepted the message.
		// Streaming response will arrive via 'chat' events handled in gateway/index.ts
	}
</script>

<div class="chat-view">
	<div class="message-list" bind:this={messageListEl} onscroll={handleScroll}>
		{#if !$activeSessionKey || $currentMessages.length === 0}
			<div class="empty-chat">
				<div class="empty-icon">&gt;_</div>
				<h2 class="empty-title">termlux</h2>
				{#if !$hasCredentials}
					<p class="empty-subtitle">Configure your gateway connection in <a href="/settings">Settings</a> to start chatting.</p>
				{:else}
					<p class="empty-subtitle">Start a new conversation.</p>
				{/if}
				<div class="empty-shortcuts">
					<span class="shortcut"><kbd>Ctrl</kbd>+<kbd>B</kbd> Toggle sidebar</span>
					<span class="shortcut"><kbd>Ctrl</kbd>+<kbd>K</kbd> Command palette</span>
					<span class="shortcut"><kbd>Ctrl</kbd>+<kbd>+/-</kbd> Font size</span>
				</div>
			</div>
		{/if}
		{#each $currentMessages as message (message.id)}
			<Message {message} />
		{/each}
		{#if $isStreaming && $streamingContent === ''}
			<div class="thinking">
				<span class="thinking-avatar">&gt;_</span>
				<div class="thinking-dots">
					<span class="dot"></span>
					<span class="dot"></span>
					<span class="dot"></span>
				</div>
			</div>
		{/if}
	</div>

	<ChatInput onSend={handleSend} />
</div>

<style>
	.chat-view {
		display: flex;
		flex-direction: column;
		height: 100%;
		overflow: hidden;
	}

	.message-list {
		flex: 1;
		overflow-y: auto;
		padding: var(--space-4) 0;
	}

	.empty-chat {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--space-4);
		padding: var(--space-8);
	}

	.empty-icon {
		font-size: 3rem;
		opacity: 0.6;
	}

	.empty-title {
		font-family: var(--font-mono);
		font-size: var(--text-xl);
		font-weight: 600;
		color: var(--text-primary);
	}

	.empty-subtitle {
		font-family: var(--font-sans);
		font-size: var(--text-md);
		color: var(--text-tertiary);
		text-align: center;
		max-width: 400px;
	}

	.empty-shortcuts {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		margin-top: var(--space-4);
	}

	.shortcut {
		font-size: var(--text-xs);
		color: var(--text-tertiary);
		display: flex;
		align-items: center;
		gap: var(--space-2);
	}

	.shortcut :global(kbd) {
		display: inline-block;
		padding: 1px 5px;
		font-family: var(--font-mono);
		font-size: var(--text-xs);
		color: var(--text-secondary);
		background: var(--surface-3);
		border: 1px solid var(--border-active);
		border-radius: var(--radius-sm);
	}

	/* Thinking indicator */
	.thinking {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		padding: var(--space-3) var(--space-4);
	}

	.thinking-avatar {
		font-size: var(--text-md);
	}

	.thinking-dots {
		display: flex;
		gap: 4px;
	}

	.thinking-dots .dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--accent-dim);
		animation: bounce 1.2s ease-in-out infinite;
	}

	.thinking-dots .dot:nth-child(2) { animation-delay: 0.1s; }
	.thinking-dots .dot:nth-child(3) { animation-delay: 0.2s; }

	@keyframes bounce {
		0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
		40% { transform: scale(1); opacity: 1; }
	}
</style>
