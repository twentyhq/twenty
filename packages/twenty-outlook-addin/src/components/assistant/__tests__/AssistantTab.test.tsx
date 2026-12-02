import { act, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import userEvent from '@testing-library/user-event';
import {
  type AgentChatSubscriptionEvent,
  type ExtendedUIMessage,
  type ExtendedUIMessagePart,
} from 'twenty-shared/ai';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { type OpenEmail } from '../../../types/OpenEmail';
import { useAgentChat } from '../../../hooks/useAgentChat';
import { readAddinChats } from '../../../utils/agent-chat/addinChatStore';
import { writeStoredSession } from '../../../utils/sessionStore';
import { AssistantTab } from '../AssistantTab';

const AssistantTabWithChat = () => {
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  return (
    <AssistantTab
      chat={useAgentChat()}
      frontendUrl="https://acme.twenty.com"
      isHistoryOpen={isHistoryOpen}
      onHistoryOpenChange={setIsHistoryOpen}
    />
  );
};

const AssistantTabFromInbox = () => {
  const chat = useAgentChat();

  return (
    <>
      <button
        type="button"
        onClick={() =>
          void chat.openInboxThread({
            threadId: 'inbox-thread-1',
            title: 'SLA breached with Grace',
            url: 'https://acme.twenty.com/inbox/inbox-thread-1',
          })
        }
      >
        Open Inbox item
      </button>
      <AssistantTab
        chat={chat}
        frontendUrl="https://acme.twenty.com"
        isHistoryOpen={false}
        onHistoryOpenChange={() => {}}
      />
    </>
  );
};

const api = vi.hoisted(() => ({
  createChatThread: vi.fn(),
  sendChatMessage: vi.fn(),
  fetchChatMessages: vi.fn(),
  answerToolCall: vi.fn(),
  subscribe: vi.fn(),
  readOpenEmail: vi.fn(),
  fetchAddinChats: vi.fn(),
  requireFreshSession: vi.fn(),
}));

vi.mock('../../../utils/agent-chat/fetchAddinChats', () => ({
  fetchAddinChats: api.fetchAddinChats,
}));
vi.mock('../../../hooks/useOpenEmailSubject', () => ({
  useOpenEmailSubject: () => 'Renewal',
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
  requireFreshSession: api.requireFreshSession,
}));

const openEmail: OpenEmail = {
  id: 'email-1',
  subject: 'Renewal',
  from: { displayName: 'Ada Lovelace', emailAddress: 'ada@acme.com' },
  to: [],
  cc: [],
  createdAt: null,
  bodyExcerpt: 'Can we talk next week?',
  isBodyTruncated: false,
  isDraft: false,
};

const userMessage = ({
  id,
  text,
}: {
  id: string;
  text: string;
}): ExtendedUIMessage => ({
  id,
  role: 'user',
  parts: [{ type: 'text', text }],
});

const assistantMessage = ({
  id,
  parts,
}: {
  id: string;
  parts: ExtendedUIMessage['parts'];
}): ExtendedUIMessage => ({ id, role: 'assistant', parts });

const PROPOSAL_PART: ExtendedUIMessagePart = {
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
};

let emitEvent: (event: AgentChatSubscriptionEvent) => void;
let failSubscription: (message: string) => void;

const sendChunks = (chunks: Record<string, unknown>[]) => {
  for (const chunk of chunks) {
    emitEvent({ type: 'stream-chunk', chunk });
  }
};

describe('AssistantTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.requireFreshSession.mockResolvedValue({
      issuer: 'https://acme.twenty.com',
    });
    api.createChatThread.mockResolvedValue('thread-1');
    api.sendChatMessage.mockResolvedValue({
      queued: false,
      streamId: 'stream-1',
    });
    api.fetchChatMessages.mockResolvedValue([]);
    api.readOpenEmail.mockResolvedValue(openEmail);
    api.fetchAddinChats.mockResolvedValue({
      threads: [],
      endCursor: null,
      hasNextPage: false,
    });
    api.subscribe.mockImplementation(({ onEvent, onError }) => {
      emitEvent = onEvent;
      failSubscription = onError;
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
      userMessage({ id: 'message-1', text: 'Who is Ada?' }),
      assistantMessage({
        id: 'reply-1',
        parts: [{ type: 'text', text: 'Ada is the CTO of Acme.' }],
      }),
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
      userMessage({ id: 'message-1', text: 'Create a follow-up task' }),
      assistantMessage({ id: 'reply-1', parts: [PROPOSAL_PART] }),
    ]);

    await act(async () => emitEvent({ type: 'stream-ended' }));

    const card = await screen.findByRole('region', { name: 'Create task' });

    expect(card).toHaveTextContent('Follow up with Ada next week');

    await userEvent.click(screen.getByRole('button', { name: 'Approve' }));

    expect(api.answerToolCall).toHaveBeenCalledTimes(1);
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

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Message' }),
      'Hello again{Enter}',
    );

    await waitFor(() => expect(api.sendChatMessage).toHaveBeenCalledTimes(2));
  });

  it('reads the open email before waiting for the conversation to start', async () => {
    render(<AssistantTabWithChat />);

    await userEvent.click(screen.getByRole('button', { name: 'Summarize' }));
    await waitFor(() => expect(api.sendChatMessage).toHaveBeenCalledTimes(1));

    expect(api.readOpenEmail.mock.invocationCallOrder[0]).toBeLessThan(
      api.createChatThread.mock.invocationCallOrder[0],
    );
  });

  it('frees the pane when the connection drops mid-reply, then reconnects', async () => {
    render(<AssistantTabWithChat />);

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Message' }),
      'Hello{Enter}',
    );
    await waitFor(() => expect(api.sendChatMessage).toHaveBeenCalledTimes(1));

    await act(async () => failSubscription('Connection lost.'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Connection lost.',
    );
    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Message' })).toBeEnabled(),
    );

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Message' }),
      'Again{Enter}',
    );

    await waitFor(() => expect(api.sendChatMessage).toHaveBeenCalledTimes(2));
    expect(api.subscribe).toHaveBeenCalledTimes(2);
    expect(api.createChatThread).toHaveBeenCalledTimes(1);
  });

  it('stays usable when the reply to an approval ends before its refresh', async () => {
    const pendingFetches: ((messages: ExtendedUIMessage[]) => void)[] = [];

    render(<AssistantTabWithChat />);

    await userEvent.click(
      screen.getByRole('button', { name: 'Follow-up task' }),
    );
    await waitFor(() => expect(api.sendChatMessage).toHaveBeenCalledTimes(1));

    api.fetchChatMessages.mockResolvedValueOnce([
      userMessage({ id: 'message-1', text: 'Create a follow-up task' }),
      assistantMessage({ id: 'reply-1', parts: [PROPOSAL_PART] }),
    ]);
    await act(async () => emitEvent({ type: 'stream-ended' }));
    await screen.findByRole('region', { name: 'Create task' });

    api.answerToolCall.mockResolvedValue('stream-2');
    api.fetchChatMessages.mockImplementation(
      () =>
        new Promise((resolve) => {
          pendingFetches.push(resolve);
        }),
    );

    await userEvent.click(screen.getByRole('button', { name: 'Approve' }));
    await waitFor(() => expect(pendingFetches).toHaveLength(1));

    await act(async () => emitEvent({ type: 'stream-ended' }));
    await waitFor(() => expect(pendingFetches).toHaveLength(2));

    await act(async () =>
      pendingFetches[1]([
        assistantMessage({
          id: 'reply-2',
          parts: [{ type: 'text', text: 'Task created.' }],
        }),
      ]),
    );
    await act(async () =>
      pendingFetches[0]([
        assistantMessage({
          id: 'reply-1',
          parts: [{ type: 'text', text: 'Older state.' }],
        }),
      ]),
    );

    expect(screen.getByText('Task created.')).toBeVisible();
    expect(screen.queryByText('Older state.')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Message' })).toBeEnabled();
  });

  it('answers a question from the agent and shows record mentions by name', async () => {
    api.answerToolCall.mockResolvedValue('stream-3');

    render(<AssistantTabWithChat />);

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Message' }),
      'Log a note{Enter}',
    );
    await waitFor(() => expect(api.sendChatMessage).toHaveBeenCalledTimes(1));

    api.fetchChatMessages.mockResolvedValue([
      userMessage({ id: 'message-1', text: 'Log a note' }),
      assistantMessage({
        id: 'reply-1',
        parts: [
          {
            type: 'text',
            text: 'I found [[record:company:d4759253-de06-415b-bca6-ede94a586804:Acme]].',
          },
          {
            type: 'tool-ask_question',
            toolCallId: 'question-1',
            state: 'output-available',
            input: {
              header: 'Note',
              question: 'Which record should the note go on?',
              options: [{ label: 'The person' }, { label: 'The company' }],
            },
            output: { success: true, result: { status: 'pending' } },
          },
        ],
      }),
    ]);

    await act(async () => emitEvent({ type: 'stream-ended' }));

    expect(await screen.findByRole('link', { name: 'Acme' })).toHaveAttribute(
      'href',
      'https://acme.twenty.com/object/company/d4759253-de06-415b-bca6-ede94a586804',
    );

    await userEvent.click(screen.getByRole('button', { name: 'The company' }));

    expect(api.answerToolCall).toHaveBeenCalledTimes(1);
    expect(api.answerToolCall).toHaveBeenCalledWith({
      threadId: 'thread-1',
      toolCallId: 'question-1',
      response: { selectedOptionIndices: [1] },
      modelId: 'default-fast-model',
    });
  });

  it('opens an Inbox item as its own thread and replies in it', async () => {
    api.fetchChatMessages.mockImplementation(async (threadId: string) =>
      threadId === 'inbox-thread-1'
        ? [
            assistantMessage({
              id: 'inbox-message-1',
              parts: [{ type: 'text', text: 'SLA breached with Grace Hopper' }],
            }),
          ]
        : [],
    );

    render(<AssistantTabFromInbox />);

    await userEvent.click(
      screen.getByRole('button', { name: 'Open Inbox item' }),
    );

    expect(
      await screen.findByText('SLA breached with Grace Hopper'),
    ).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Open in Twenty' }),
    ).toHaveAttribute('href', 'https://acme.twenty.com/inbox/inbox-thread-1');

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Message' }),
      'Draft an email to her{Enter}',
    );
    await waitFor(() => expect(api.sendChatMessage).toHaveBeenCalledTimes(1));

    expect(api.sendChatMessage.mock.calls[0][0]).toMatchObject({
      threadId: 'inbox-thread-1',
      text: 'Draft an email to her',
    });
    expect(api.createChatThread).not.toHaveBeenCalled();
    expect(api.readOpenEmail).not.toHaveBeenCalled();
    expect(readAddinChats('https://acme.twenty.com')).toEqual([]);
  });

  it('reopens a past chat without the open email until asked for it', async () => {
    api.fetchAddinChats.mockResolvedValue({
      threads: [
        {
          id: 'thread-9',
          title: 'Weekly report',
          lastMessageText: 'Here is the report.',
          lastActivityAt: null,
          isDirectMessage: false,
          subject: 'Q4 numbers',
        },
      ],
      endCursor: null,
      hasNextPage: false,
    });
    api.fetchChatMessages.mockImplementation(async (threadId: string) =>
      threadId === 'thread-9'
        ? [
            userMessage({ id: 'old-1', text: 'Write the weekly report' }),
            assistantMessage({
              id: 'old-2',
              parts: [{ type: 'text', text: 'Here is the report.' }],
            }),
          ]
        : [],
    );

    render(<AssistantTabWithChat />);

    await userEvent.click(screen.getByRole('button', { name: 'Chat history' }));
    await userEvent.click(
      await screen.findByRole('button', {
        name: /Weekly report.*About: Q4 numbers/,
      }),
    );

    expect(await screen.findByText('Write the weekly report')).toBeVisible();

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Message' }),
      'Add the numbers{Enter}',
    );
    await waitFor(() => expect(api.sendChatMessage).toHaveBeenCalledTimes(1));

    expect(api.sendChatMessage.mock.calls[0][0]).toMatchObject({
      threadId: 'thread-9',
      text: 'Add the numbers',
    });
    expect(api.readOpenEmail).not.toHaveBeenCalled();
    expect(api.createChatThread).not.toHaveBeenCalled();

    await act(async () => emitEvent({ type: 'stream-ended' }));
    await userEvent.click(
      await screen.findByRole('button', { name: 'Use the open email' }),
    );
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Message' }),
      'Does this email change anything?{Enter}',
    );
    await waitFor(() => expect(api.sendChatMessage).toHaveBeenCalledTimes(2));

    expect(api.sendChatMessage.mock.calls[1][0].text).toContain(
      '<outlook_context>',
    );
  });

  const mockWeeklyReportChat = () =>
    api.fetchAddinChats.mockResolvedValue({
      threads: [
        {
          id: 'thread-9',
          title: 'Weekly report',
          lastMessageText: 'Here is the report.',
          lastActivityAt: null,
          isDirectMessage: false,
          subject: null,
        },
      ],
      endCursor: null,
      hasNextPage: false,
    });

  const openWeeklyReport = async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Chat history' }));
    await userEvent.click(
      await screen.findByRole('button', { name: /Weekly report/ }),
    );
  };

  it('opens a past chat while a reply is still running', async () => {
    mockWeeklyReportChat();
    api.fetchChatMessages.mockImplementation(async (threadId: string) =>
      threadId === 'thread-9'
        ? [userMessage({ id: 'old-1', text: 'Write the weekly report' })]
        : [],
    );

    render(<AssistantTabWithChat />);

    await userEvent.click(screen.getByRole('button', { name: 'Summarize' }));
    await waitFor(() => expect(api.sendChatMessage).toHaveBeenCalledTimes(1));
    await openWeeklyReport();

    expect(await screen.findByText('Write the weekly report')).toBeVisible();
  });

  it('keeps the end of the left reply from touching the chat opened after it', async () => {
    let failLeftRefresh: (error: Error) => void = () => {};

    mockWeeklyReportChat();
    api.fetchChatMessages.mockImplementation((threadId: string) =>
      threadId === 'thread-9'
        ? Promise.resolve([
            userMessage({ id: 'old-1', text: 'Write the weekly report' }),
          ])
        : new Promise((_resolve, reject) => {
            failLeftRefresh = reject;
          }),
    );

    render(<AssistantTabWithChat />);

    await userEvent.click(screen.getByRole('button', { name: 'Summarize' }));
    await waitFor(() => expect(api.sendChatMessage).toHaveBeenCalledTimes(1));
    await act(async () => emitEvent({ type: 'stream-ended' }));
    await openWeeklyReport();
    expect(await screen.findByText('Write the weekly report')).toBeVisible();

    await act(async () => failLeftRefresh(new Error('Refresh failed')));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Message' })).toBeEnabled();
  });

  it('does not post a pending message into a chat opened before it was sent', async () => {
    let finishReadingEmail: (email: OpenEmail) => void = () => {};

    mockWeeklyReportChat();
    api.readOpenEmail.mockReturnValue(
      new Promise<OpenEmail>((resolve) => {
        finishReadingEmail = resolve;
      }),
    );

    render(<AssistantTabWithChat />);

    await userEvent.click(screen.getByRole('button', { name: 'Summarize' }));
    await openWeeklyReport();
    await waitFor(() =>
      expect(api.fetchChatMessages).toHaveBeenCalledWith('thread-9'),
    );
    await act(async () => finishReadingEmail(openEmail));

    expect(api.sendChatMessage).not.toHaveBeenCalled();
    expect(api.createChatThread).not.toHaveBeenCalled();
  });

  it('does not listen to a chat left while its connection was starting', async () => {
    let finishSessionCheck: (session: { issuer: string }) => void = () => {};

    api.fetchAddinChats.mockResolvedValue({
      threads: [
        {
          id: 'thread-9',
          title: 'Weekly report',
          lastMessageText: null,
          lastActivityAt: null,
          isDirectMessage: false,
          subject: null,
        },
        {
          id: 'thread-8',
          title: 'Board prep',
          lastMessageText: null,
          lastActivityAt: null,
          isDirectMessage: false,
          subject: null,
        },
      ],
      endCursor: null,
      hasNextPage: false,
    });
    api.requireFreshSession.mockReturnValueOnce(
      new Promise((resolve) => {
        finishSessionCheck = resolve;
      }),
    );

    render(<AssistantTabWithChat />);

    await userEvent.click(screen.getByRole('button', { name: 'Chat history' }));
    await userEvent.click(
      await screen.findByRole('button', { name: /Weekly report/ }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Chat history' }));
    await userEvent.click(
      await screen.findByRole('button', { name: /Board prep/ }),
    );
    await waitFor(() =>
      expect(api.subscribe).toHaveBeenCalledWith(
        expect.objectContaining({ threadId: 'thread-8' }),
      ),
    );

    await act(async () =>
      finishSessionCheck({ issuer: 'https://acme.twenty.com' }),
    );

    expect(api.subscribe).not.toHaveBeenCalledWith(
      expect.objectContaining({ threadId: 'thread-9' }),
    );
  });

  it('remembers a chat it starts, with the email it is about', async () => {
    render(<AssistantTabWithChat />);

    await userEvent.click(screen.getByRole('button', { name: 'Summarize' }));
    await waitFor(() => expect(api.sendChatMessage).toHaveBeenCalledTimes(1));

    expect(readAddinChats('https://acme.twenty.com')).toEqual([
      { threadId: 'thread-1', subject: 'Renewal' },
    ]);
  });

  const openInboxRequest = async (promptApplicationId: string | null) => {
    await writeStoredSession({
      issuer: 'https://acme.twenty.com',
      clientId: 'client-id',
      tokenEndpoint: 'https://acme.twenty.com/oauth/token',
      revocationEndpoint: null,
      accessToken: `header.${btoa(JSON.stringify({ applicationId: 'addin' }))}.signature`,
      refreshToken: 'refresh-token',
      expiresAt: Date.now() + 60_000,
    });
    api.fetchChatMessages.mockImplementation(async (threadId: string) =>
      threadId === 'inbox-thread-1'
        ? [
            {
              ...userMessage({ id: 'prompt-1', text: 'Update Katherine' }),
              threadId: 'inbox-thread-1',
              metadata: {
                turnId: 'turn-1',
                senderApplicationId: promptApplicationId,
              },
            },
            {
              ...assistantMessage({
                id: 'reply-1',
                parts: [
                  { type: 'text', text: 'Katherine changed jobs' },
                  PROPOSAL_PART,
                ],
              }),
              threadId: 'inbox-thread-1',
              metadata: { turnId: 'turn-1' },
            },
          ]
        : [],
    );

    render(<AssistantTabFromInbox />);

    await userEvent.click(
      screen.getByRole('button', { name: 'Open Inbox item' }),
    );
  };

  it('answers a request made in Twenty from the add-in', async () => {
    await openInboxRequest(null);

    expect(
      await screen.findByRole('button', { name: 'Approve' }),
    ).toBeEnabled();
    expect(
      screen.queryByText(/Another app made this request/),
    ).not.toBeInTheDocument();
  });

  it('leaves a request another app made to that app', async () => {
    await openInboxRequest('other-app');

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Approve' })).toBeDisabled(),
    );
    expect(screen.getByText(/Another app made this request/)).toBeVisible();
  });

  it('shows why an Inbox item could not be opened', async () => {
    api.fetchChatMessages.mockRejectedValue(new Error('Thread not found'));

    render(<AssistantTabFromInbox />);

    await userEvent.click(
      screen.getByRole('button', { name: 'Open Inbox item' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Thread not found',
    );
  });
});
