import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  type AgentChatSubscriptionEvent,
  type ExtendedUIMessage,
} from 'twenty-shared/ai';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { type OpenEmail } from '../../../types/OpenEmail';
import { useAgentChat } from '../../../hooks/useAgentChat';
import { AssistantTab } from '../AssistantTab';

const AssistantTabWithChat = () => <AssistantTab chat={useAgentChat()} />;

const api = vi.hoisted(() => ({
  createChatThread: vi.fn(),
  sendChatMessage: vi.fn(),
  fetchChatMessages: vi.fn(),
  answerToolCall: vi.fn(),
  subscribe: vi.fn(),
  readOpenEmail: vi.fn(),
}));

vi.mock('../../../utils/agent-chat/createChatThread', () => ({
  createChatThread: api.createChatThread,
}));
vi.mock('../../../utils/agent-chat/sendChatMessage', () => ({
  sendChatMessage: api.sendChatMessage,
}));
vi.mock('../../../utils/agent-chat/fetchChatMessages', () => ({
  fetchChatMessages: api.fetchChatMessages,
}));
vi.mock('../../../utils/agent-chat/answerToolCall', () => ({
  answerToolCall: api.answerToolCall,
}));
vi.mock('../../../utils/agent-chat/subscribeToAgentChatEvents', () => ({
  subscribeToAgentChatEvents: api.subscribe,
}));
vi.mock('../../../utils/email/readOpenEmail', () => ({
  readOpenEmail: api.readOpenEmail,
}));
vi.mock('../../../utils/requireFreshSession', () => ({
  requireFreshSession: async () => ({ issuer: 'https://acme.twenty.com' }),
}));

const openEmail: OpenEmail = {
  id: 'email-1',
  subject: 'Renewal',
  from: { displayName: 'Ada Lovelace', emailAddress: 'ada@acme.com' },
  to: [],
  cc: [],
  receivedAt: null,
  bodyExcerpt: 'Can we talk next week?',
};

const userMessage = (id: string, text: string): ExtendedUIMessage => ({
  id,
  role: 'user',
  parts: [{ type: 'text', text }],
});

const assistantMessage = (
  id: string,
  parts: ExtendedUIMessage['parts'],
): ExtendedUIMessage => ({ id, role: 'assistant', parts });

let emitEvent: (event: AgentChatSubscriptionEvent) => void;

const sendChunks = (chunks: Record<string, unknown>[]) => {
  for (const chunk of chunks) {
    emitEvent({ type: 'stream-chunk', chunk });
  }
};

describe('AssistantTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.createChatThread.mockResolvedValue('thread-1');
    api.sendChatMessage.mockResolvedValue(undefined);
    api.fetchChatMessages.mockResolvedValue([]);
    api.readOpenEmail.mockResolvedValue(openEmail);
    api.subscribe.mockImplementation(({ onEvent }) => {
      emitEvent = onEvent;
      queueMicrotask(() => onEvent({ type: 'keepalive' }));

      return vi.fn();
    });
  });

  it('sends a suggestion with the open email as context, only once per email', async () => {
    render(<AssistantTabWithChat />);

    await userEvent.click(screen.getByRole('button', { name: 'Summarize' }));

    await waitFor(() => expect(api.sendChatMessage).toHaveBeenCalledTimes(1));

    const firstText: string = api.sendChatMessage.mock.calls[0][0].text;

    expect(firstText).toContain('<outlook_context>');
    expect(firstText).toContain('From: Ada Lovelace <ada@acme.com>');
    expect(firstText).toMatch(/Summarize this email in a few bullet points\.$/);
    expect(api.sendChatMessage.mock.calls[0][0].modelId).toBe(
      'default-extra-fast-model',
    );
    expect(
      screen.getByText('Summarize this email in a few bullet points.'),
    ).toBeVisible();

    await act(async () => emitEvent({ type: 'stream-ended' }));

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Message' }),
      'And the company?{Enter}',
    );

    await waitFor(() => expect(api.sendChatMessage).toHaveBeenCalledTimes(2));
    expect(api.sendChatMessage.mock.calls[1][0]).toMatchObject({
      text: 'And the company?',
      modelId: 'default-fast-model',
    });
    expect(api.createChatThread).toHaveBeenCalledTimes(1);
  });

  it('streams the reply, then shows the saved messages once the turn ends', async () => {
    render(<AssistantTabWithChat />);

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Message' }),
      'Who is Ada?{Enter}',
    );
    await waitFor(() => expect(api.sendChatMessage).toHaveBeenCalled());

    await act(async () => {
      sendChunks([
        { type: 'start', messageId: 'reply-1' },
        { type: 'text-start', id: 'text-1' },
        { type: 'text-delta', id: 'text-1', delta: 'Ada works ' },
        { type: 'text-delta', id: 'text-1', delta: 'at Acme.' },
      ]);
    });

    expect(await screen.findByText('Ada works at Acme.')).toBeVisible();

    api.fetchChatMessages.mockResolvedValue([
      userMessage('message-1', 'Who is Ada?'),
      assistantMessage('reply-1', [
        { type: 'text', text: 'Ada is the CTO of Acme.' },
      ]),
    ]);

    await act(async () => emitEvent({ type: 'stream-ended' }));

    expect(await screen.findByText('Ada is the CTO of Acme.')).toBeVisible();
    expect(screen.queryByText('Ada works at Acme.')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Message' })).toBeEnabled();
  });

  it('asks for approval before a write and sends the answer', async () => {
    api.answerToolCall.mockResolvedValue('stream-2');

    render(<AssistantTabWithChat />);

    await userEvent.click(
      screen.getByRole('button', { name: 'Follow-up task' }),
    );
    await waitFor(() => expect(api.sendChatMessage).toHaveBeenCalled());

    api.fetchChatMessages.mockResolvedValue([
      userMessage('message-1', 'Create a follow-up task'),
      assistantMessage('reply-1', [
        {
          type: 'tool-propose_tool_call',
          toolCallId: 'call-1',
          state: 'output-available',
          input: {},
          output: {
            success: true,
            message: 'awaiting',
            result: {
              status: 'pending',
              proposal: {
                toolName: 'create_records',
                toolLabel: 'Create task',
                summary: 'Follow up with Ada next week',
                arguments: { title: 'Follow up with Ada' },
                template: 'arguments',
              },
            },
          },
        } as ExtendedUIMessage['parts'][number],
      ]),
    ]);

    await act(async () => emitEvent({ type: 'stream-ended' }));

    const card = await screen.findByRole('region', { name: 'Create task' });

    expect(card).toHaveTextContent('Follow up with Ada next week');

    await userEvent.click(screen.getByRole('button', { name: 'Approve' }));

    expect(api.answerToolCall).toHaveBeenCalledWith({
      threadId: 'thread-1',
      toolCallId: 'call-1',
      response: { decision: 'approve' },
      modelId: 'default-fast-model',
    });
  });

  it('shows why a message could not be sent and lets the person retry', async () => {
    api.sendChatMessage.mockRejectedValueOnce(
      new Error('You do not have permission to use AI.'),
    );

    render(<AssistantTabWithChat />);

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Message' }),
      'Hello{Enter}',
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You do not have permission to use AI.',
    );
    expect(screen.getByRole('textbox', { name: 'Message' })).toBeEnabled();
  });
});
