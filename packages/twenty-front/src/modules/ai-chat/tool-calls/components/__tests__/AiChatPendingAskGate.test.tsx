import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getDefaultStore } from 'jotai';
import { useContext } from 'react';
import {
  type AskQuestionItem,
  type ExtendedUIMessage,
  type ProposedToolCall,
  type RequestFormField,
} from 'twenty-shared/ai';

import { aiChatComposerDraftsState } from '@/ai-chat/states/composer/aiChatComposerDraftsState';
import { aiChatThreadDisplayedMessagesFamilyState } from '@/ai-chat/states/display/aiChatThreadDisplayedMessagesFamilyState';
import { AiChatPendingAskGate } from '@/ai-chat/tool-calls/components/AiChatPendingAskGate';
import { AiChatToolCallRequestStackContext } from '@/ai-chat/tool-calls/contexts/AiChatToolCallRequestStackContext';
import { aiChatRecordApprovalAnsweringToolCallIdsFamilyState } from '@/ai-chat/tool-calls/states/aiChatRecordApprovalAnsweringToolCallIdsFamilyState';
import { type AiChatPendingQuestion } from '@/ai-chat/tool-calls/types/AiChatPendingQuestion';
import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';

const MockRequestStackSlots = () => {
  const { pager } = useContext(AiChatToolCallRequestStackContext);

  return <>{pager}</>;
};

const useAiChatToolCallRequests = jest.fn();
let displayedThreadId = 'thread-1';
jest.mock('@/ai-chat/hooks/useAiChatInstanceOrThrow', () => ({
  useAiChatInstanceOrThrow: () => ({
    instanceId: 'chat',
    threadId: displayedThreadId,
    onThreadChange: () => {},
  }),
}));
jest.mock('@/ai-chat/tool-calls/hooks/useAiChatToolCallRequests', () => ({
  useAiChatToolCallRequests: () => useAiChatToolCallRequests(),
}));
jest.mock('@/ai-chat/tool-calls/hooks/useAiChatPendingToolCalls', () => ({
  useAiChatPendingToolCalls: () =>
    useAiChatToolCallRequests().flatMap(
      (toolCallRequest: AiChatToolCallRequest) =>
        toolCallRequest.status === 'pending'
          ? [toolCallRequest.pendingToolCall]
          : [],
    ),
}));
jest.mock(
  '@/ai-chat/tool-calls/components/AiChatPausingToolStatusRenderer',
  () => ({
    AiChatPausingToolStatusRenderer: ({
      toolPart,
    }: {
      toolPart: { toolCallId: string };
    }) => (
      <div role="group" aria-label="Answered request">
        {toolPart.toolCallId}
      </div>
    ),
  }),
);
jest.mock('@/ai-chat/tool-calls/components/AiChatQuestionCard', () => ({
  AiChatQuestionCard: ({
    pendingQuestion,
  }: {
    pendingQuestion: AiChatPendingQuestion;
  }) => (
    <div role="group" aria-label="Questions">
      {pendingQuestion.question.question}
      <MockRequestStackSlots />
    </div>
  ),
}));
jest.mock('@/ai-chat/tool-calls/components/AiChatFormCard', () => ({
  AiChatFormCard: ({ fields }: { fields: RequestFormField[] }) => (
    <div role="group" aria-label="Form">
      {fields[0].label}
      <MockRequestStackSlots />
    </div>
  ),
}));
jest.mock('@/ai-chat/tool-calls/components/AiChatRecordApprovalDeck', () => ({
  AiChatRecordApprovalDeck: () => (
    <div role="group" aria-label="Record approvals" />
  ),
}));
jest.mock('@/ai-chat/tool-calls/components/AiChatToolFrontComponent', () => ({
  AiChatToolFrontComponent: () => (
    <div>
      App card
      <input aria-label="App draft" />
    </div>
  ),
}));
jest.mock('@/ai-chat/tool-calls/components/AiChatToolCallApprovalCard', () => {
  const { AiChatToolCallApprovalFrontComponent } = jest.requireActual(
    '@/ai-chat/tool-calls/components/AiChatToolCallApprovalFrontComponent',
  );

  return {
    AiChatToolCallApprovalCard: ({
      toolCallId,
      proposal,
    }: {
      toolCallId: string;
      proposal: ProposedToolCall;
    }) =>
      proposal.toolName === 'app_tool' ? (
        <AiChatToolCallApprovalFrontComponent
          frontComponentId="app-card"
          toolCall={{
            toolCallId,
            toolName: proposal.toolName,
            status: 'approval-requested',
            input: proposal.arguments,
          }}
          onToolCallApprovalAnswer={() => {}}
          fallback={null}
        />
      ) : (
        <div role="group" aria-label="Tool call approval">
          {proposal.summary}
          <textarea aria-label="Email body" />
          <MockRequestStackSlots />
        </div>
      ),
  };
});

const QUESTION: AskQuestionItem = {
  header: 'Plan',
  question: 'Which plan?',
  options: [{ label: 'Pro' }, { label: 'Team' }],
};

const EMAIL_APPROVAL = {
  toolCallId: 'call-2',
  kind: 'toolCallApproval',
  proposal: {
    toolName: 'send_email',
    toolLabel: 'Send Email',
    summary: 'Your renewal',
    arguments: {},
    template: 'email',
  },
  isPostedByWorkflow: false,
};

const APP_TOOL_APPROVAL = {
  toolCallId: 'call-6',
  kind: 'toolCallApproval',
  proposal: {
    toolName: 'app_tool',
    toolLabel: 'App tool',
    summary: 'Drawn by an app',
    arguments: {},
    template: 'generic',
  },
  isPostedByWorkflow: false,
};

const RECORD_APPROVAL = {
  toolCallId: 'call-5',
  kind: 'toolCallApproval',
  proposal: {
    toolName: 'create_person',
    toolLabel: 'Create person',
    summary: 'Ada Lovelace',
    arguments: {},
    template: 'recordCreate',
    objectNameSingular: 'person',
  },
  isPostedByWorkflow: false,
};

const buildQueuedApprovalPart = (toolCallId: string) => ({
  type: 'tool-propose_tool_call' as const,
  toolCallId,
  state: 'output-available' as const,
  input: {
    toolName: EMAIL_APPROVAL.proposal.toolName,
    arguments: EMAIL_APPROVAL.proposal.arguments,
    summary: EMAIL_APPROVAL.proposal.summary,
  },
  output: {
    success: true,
    result: { status: 'queued', proposal: EMAIL_APPROVAL.proposal },
  },
});

const toPendingRequest = <TPendingToolCall extends { toolCallId: string }>(
  pendingToolCall: TPendingToolCall,
) => ({
  status: 'pending',
  toolCallId: pendingToolCall.toolCallId,
  pendingToolCall,
});

const toAnsweredRequest = (toolCallId: string) => ({
  status: 'answered',
  toolCallId,
  toolPart: buildQueuedApprovalPart(toolCallId),
});

const mockPendingToolCalls = <TPendingToolCall extends { toolCallId: string }>(
  pendingToolCalls: TPendingToolCall[],
) =>
  useAiChatToolCallRequests.mockReturnValue(
    pendingToolCalls.map(toPendingRequest),
  );

const setDisplayedMessages = (messages: ExtendedUIMessage[]) =>
  getDefaultStore().set(
    aiChatThreadDisplayedMessagesFamilyState.atomFamily({
      threadId: 'thread-1',
    }),
    messages,
  );

const renderGate = () =>
  render(
    <I18nProvider i18n={i18n}>
      <AiChatPendingAskGate>
        <textarea
          aria-label="Message"
          onChange={(event) =>
            getDefaultStore().set(aiChatComposerDraftsState.atom, {
              [displayedThreadId]: event.target.value,
            })
          }
        />
      </AiChatPendingAskGate>
    </I18nProvider>,
  );

describe('AiChatPendingAskGate', () => {
  beforeEach(() => {
    getDefaultStore().set(aiChatComposerDraftsState.atom, {});
    setDisplayedMessages([]);
    getDefaultStore().set(
      aiChatRecordApprovalAnsweringToolCallIdsFamilyState.atomFamily({
        threadId: 'thread-1',
      }),
      [],
    );
  });

  afterEach(() => {
    displayedThreadId = 'thread-1';
  });

  it('shows the question the thread waits on in place of the composer', () => {
    mockPendingToolCalls([
      { toolCallId: 'call-1', kind: 'question', question: QUESTION },
    ]);

    renderGate();

    expect(screen.getByRole('group', { name: 'Questions' })).toHaveTextContent(
      'Which plan?',
    );
    expect(screen.queryByRole('textbox', { name: 'Message' })).toBeNull();
  });

  it('keeps the composer usable under an email waiting for approval', () => {
    mockPendingToolCalls([EMAIL_APPROVAL]);

    renderGate();

    expect(
      screen.getByRole('group', { name: 'Tool call approval' }),
    ).toHaveTextContent('Your renewal');
    expect(screen.getByRole('textbox', { name: 'Message' })).toBeVisible();
  });

  it('shows an approval a workflow waits on in place of the composer', () => {
    mockPendingToolCalls([{ ...EMAIL_APPROVAL, isPostedByWorkflow: true }]);

    renderGate();

    expect(
      screen.getByRole('group', { name: 'Tool call approval' }),
    ).toHaveTextContent('Your renewal');
    expect(screen.queryByRole('textbox', { name: 'Message' })).toBeNull();
  });

  it.each([
    {
      name: 'shows a last record approval on its own card',
      answeringToolCallIds: [],
      groupName: 'Tool call approval',
    },
    {
      name: 'keeps the deck while its last record approval is being answered',
      answeringToolCallIds: ['call-5'],
      groupName: 'Record approvals',
    },
  ])('$name', ({ answeringToolCallIds, groupName }) => {
    mockPendingToolCalls([RECORD_APPROVAL]);
    getDefaultStore().set(
      aiChatRecordApprovalAnsweringToolCallIdsFamilyState.atomFamily({
        threadId: 'thread-1',
      }),
      answeringToolCallIds,
    );

    renderGate();

    expect(screen.getByRole('group', { name: groupName })).toBeVisible();
  });

  it('shows a form to fill in place of the composer', () => {
    mockPendingToolCalls([
      {
        toolCallId: 'call-4',
        kind: 'form',
        fields: [{ name: 'closeDate', label: 'Close date', type: 'DATE' }],
      },
    ]);

    renderGate();

    expect(screen.getByRole('group', { name: 'Form' })).toHaveTextContent(
      'Close date',
    );
    expect(screen.queryByRole('textbox', { name: 'Message' })).toBeNull();
  });

  it('steps through several requests, starting with the oldest', async () => {
    mockPendingToolCalls([
      EMAIL_APPROVAL,
      { toolCallId: 'call-3', kind: 'question', question: QUESTION },
    ]);

    renderGate();

    expect(screen.getByText('1/2')).toBeInTheDocument();
    expect(
      screen.getByRole('group', { name: 'Tool call approval' }),
    ).toBeVisible();
    expect(screen.queryByRole('group', { name: 'Questions' })).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Previous request' }),
    ).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Next request' }));

    expect(screen.getByText('2/2')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Questions' })).toBeVisible();
    expect(
      screen.queryByRole('group', { name: 'Tool call approval' }),
    ).toBeNull();
    expect(screen.queryByRole('textbox', { name: 'Message' })).toBeNull();
  });

  it('shows a single request drawn by an app without a pager card', () => {
    mockPendingToolCalls([APP_TOOL_APPROVAL]);

    renderGate();

    expect(screen.getByText('App card').nextElementSibling).toBeNull();
    expect(screen.queryByRole('group', { name: 'Requests' })).toBeNull();
  });

  it('keeps app navigation outside the card and the composer expanded until the draft is cleared', async () => {
    mockPendingToolCalls([APP_TOOL_APPROVAL, EMAIL_APPROVAL]);

    renderGate();

    expect(screen.getByText('App card').nextElementSibling).toBeNull();
    const pager = screen.getByRole('group', { name: 'Requests' });
    expect(pager).toHaveAttribute('data-orientation', 'horizontal');
    expect(screen.getByText('1/2')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Next request' }));
    expect(screen.getByText('2/2')).toBeVisible();
    expect(
      screen.getByRole('group', { name: 'Tool call approval' }),
    ).not.toContainElement(pager);
    const input = screen.getByRole('textbox', { name: 'Message' });
    await userEvent.type(input, 'a');
    await userEvent.tab();
    expect(input).not.toHaveFocus();
    expect(pager).toHaveAttribute('data-orientation', 'vertical');

    await userEvent.click(input);
    await userEvent.keyboard('{Escape}');
    expect(input).toHaveValue('a');
    expect(pager).toHaveAttribute('data-orientation', 'vertical');

    await userEvent.clear(input);
    expect(pager).toHaveAttribute('data-orientation', 'vertical');
    await userEvent.keyboard('{Escape}');
    expect(pager).toHaveAttribute('data-orientation', 'horizontal');
  });

  it('keeps focus in the open composer when paging in either direction', async () => {
    mockPendingToolCalls([APP_TOOL_APPROVAL, EMAIL_APPROVAL]);

    renderGate();

    const input = screen.getByRole('textbox', { name: 'Message' });
    const pager = screen.getByRole('group', { name: 'Requests' });

    await userEvent.click(input);
    await userEvent.click(screen.getByRole('button', { name: 'Next request' }));

    expect(screen.getByText('2/2')).toBeVisible();
    expect(input).toHaveFocus();
    expect(pager).toHaveAttribute('data-orientation', 'vertical');

    await userEvent.click(
      screen.getByRole('button', { name: 'Previous request' }),
    );

    expect(screen.getByText('1/2')).toBeVisible();
    expect(input).toHaveFocus();
    expect(pager).toHaveAttribute('data-orientation', 'vertical');

    await userEvent.click(document.body);
    expect(pager).toHaveAttribute('data-orientation', 'horizontal');
  });

  it.each([4, 15])(
    'keeps the pager vertical through all %i requests while editing',
    async (count) => {
      mockPendingToolCalls(
        Array.from({ length: count }, (_, index) => ({
          ...EMAIL_APPROVAL,
          toolCallId: `call-${index}`,
        })),
      );
      renderGate();

      const user = userEvent.setup();
      const input = screen.getByRole('textbox', { name: 'Message' });
      const pager = screen.getByRole('group', { name: 'Requests' });
      await user.click(input);
      for (let index = 1; index <= count; index++) {
        expect(pager).toHaveAttribute('data-orientation', 'vertical');
        expect(pager).toHaveTextContent(`${index}/${count}`);
        expect(input).toHaveFocus();
        if (index < count) {
          await user.click(
            screen.getByRole('button', { name: 'Next request' }),
          );
        }
      }

      await user.keyboard('{Escape}');
      expect(pager).toHaveAttribute('data-orientation', 'horizontal');
      expect(pager).toHaveTextContent(`${count}/${count}`);
    },
  );

  it('shows up to nine pending cards behind the current request without losing editor focus', async () => {
    mockPendingToolCalls(
      Array.from({ length: 15 }, (_, index) => ({
        ...EMAIL_APPROVAL,
        toolCallId: `call-${index}`,
      })),
    );
    renderGate();

    const input = screen.getByRole('textbox', { name: 'Message' });
    await userEvent.click(input);
    expect(
      screen.getAllByRole('button', { name: /Show request/ }),
    ).toHaveLength(9);
    await userEvent.click(
      screen.getByRole('button', { name: 'Show request 10 of 15' }),
    );
    expect(screen.getByText('10/15')).toBeVisible();
    expect(input).toHaveFocus();

    await userEvent.click(
      screen.getByRole('button', { name: 'Show request 15 of 15' }),
    );
    expect(screen.getByText('15/15')).toBeVisible();
    await userEvent.click(
      screen.getByRole('button', { name: 'Show request 1 of 15' }),
    );
    expect(screen.getByText('1/15')).toBeVisible();
  });

  it('wraps backwards through requests without losing the draft', async () => {
    mockPendingToolCalls([
      APP_TOOL_APPROVAL,
      {
        ...EMAIL_APPROVAL,
        toolCallId: 'call-3',
        proposal: { ...EMAIL_APPROVAL.proposal, summary: 'Other email' },
      },
      EMAIL_APPROVAL,
    ]);
    renderGate();

    const user = userEvent.setup();
    const input = screen.getByRole('textbox', { name: 'Message' });
    await user.type(input, 'Change the date');
    const edge = screen.getByRole('button', { name: 'Show request 3 of 3' });
    const preview = screen.getByText('Your renewal');

    expect(preview).not.toBeVisible();
    await user.pointer([
      { keys: '[MouseLeft>]', target: edge, coords: { y: 200 } },
      { target: edge, coords: { y: 80 } },
    ]);
    expect(preview).toBeVisible();
    expect(screen.getByText('3/3')).toBeVisible();

    await user.pointer({ keys: '[/MouseLeft]', target: preview });
    expect(screen.getByText('3/3')).toBeVisible();
    expect(input).toHaveFocus();
    expect(input).toHaveValue('Change the date');

    await user.click(
      screen.getByRole('button', { name: 'Show request 1 of 3' }),
    );
    expect(screen.getByText('1/3')).toBeVisible();
  });

  it('cycles the whole pile in either direction during a single drag', async () => {
    mockPendingToolCalls(
      Array.from({ length: 15 }, (_, index) => ({
        ...EMAIL_APPROVAL,
        toolCallId: `call-${index}`,
      })),
    );
    renderGate();
    const user = userEvent.setup();
    const target = screen.getByRole('button', { name: 'Show request 5 of 15' });

    await user.pointer([
      { keys: '[MouseLeft>]', target, coords: { y: 200 } },
      { target, coords: { y: 216 } },
    ]);
    expect(screen.getByText('1/15')).toBeVisible();
    await user.pointer({ target, coords: { y: 310 } });
    expect(screen.getByText('2/15')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Show request 1 of 15' }),
    ).toBeNull();

    await user.pointer({ target, coords: { y: 430 } });
    expect(screen.getByText('3/15')).toBeVisible();
    await user.pointer({ target, coords: { y: 90 } });
    expect(screen.getByText('15/15')).toBeVisible();
    await user.pointer({ keys: '[/MouseLeft]', target });
    expect(screen.getByText('15/15')).toBeVisible();
  });

  it('keeps the held request visible at the back until release in a long pile', async () => {
    mockPendingToolCalls(
      Array.from({ length: 15 }, (_, index) => ({
        ...EMAIL_APPROVAL,
        toolCallId: `call-${index}`,
      })),
    );
    renderGate();
    const user = userEvent.setup();
    const held = screen.getByRole('button', { name: 'Show request 2 of 15' });
    const target = screen.getByRole('button', { name: 'Show request 4 of 15' });

    await user.pointer([
      { keys: '[MouseLeft>]', target: held, coords: { y: 200 } },
      { target, coords: { y: 424 } },
    ]);

    expect(screen.getByText('3/15')).toBeVisible();
    expect(
      screen.getAllByRole('button', { name: /Show request/ }),
    ).toHaveLength(9);
    expect(
      screen.getByRole('button', { name: 'Show request 2 of 15' }),
    ).toBeVisible();

    await user.pointer({ keys: '[/MouseLeft]', target });
    expect(
      screen.queryByRole('button', { name: 'Show request 2 of 15' }),
    ).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Show request 12 of 15' }),
    ).toBeVisible();
  });

  it('skips answered requests when rotating and snaps back on a short pull', async () => {
    useAiChatToolCallRequests.mockReturnValue([
      toPendingRequest(APP_TOOL_APPROVAL),
      toAnsweredRequest('call-1'),
      toPendingRequest(EMAIL_APPROVAL),
    ]);
    renderGate();
    const user = userEvent.setup();
    const target = screen.getByRole('button', { name: 'Show request 3 of 3' });
    await user.pointer([
      { keys: '[MouseLeft>]', target, coords: { y: 100 } },
      { target, coords: { y: 120 } },
      { keys: '[/MouseLeft]', target },
    ]);
    expect(screen.getByText('1/3')).toBeVisible();
    await user.pointer([
      { keys: '[MouseLeft>]', target, coords: { y: 100 } },
      { target, coords: { y: 200 } },
      { keys: '[/MouseLeft]', target: screen.getByText('Your renewal') },
    ]);
    expect(screen.getByText('3/3')).toBeVisible();
  });

  it('only shows pending requests behind the active card', async () => {
    useAiChatToolCallRequests.mockReturnValue([
      toPendingRequest(APP_TOOL_APPROVAL),
      toAnsweredRequest('call-1'),
      toPendingRequest(EMAIL_APPROVAL),
    ]);
    renderGate();

    expect(
      screen.getAllByRole('button', { name: /Show request/ }),
    ).toHaveLength(1);
    await userEvent.click(
      screen.getByRole('button', { name: 'Show request 3 of 3' }),
    );
    expect(screen.getByText('3/3')).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Show request 1 of 3' }),
    ).toBeVisible();
  });

  it('says nothing runs until every request of a batch is answered', async () => {
    mockPendingToolCalls([
      EMAIL_APPROVAL,
      { toolCallId: 'call-3', kind: 'question', question: QUESTION },
    ]);

    renderGate();

    await userEvent.hover(screen.getByRole('group', { name: 'Requests' }));

    expect(
      await screen.findByText('Nothing runs until every request is answered'),
    ).toBeInTheDocument();
  });

  it('keeps the editor expanded when the draft needs space for a preview', () => {
    mockPendingToolCalls([APP_TOOL_APPROVAL, EMAIL_APPROVAL]);

    render(
      <I18nProvider i18n={i18n}>
        <AiChatPendingAskGate canCollapse={false}>
          <textarea aria-label="Message" />
        </AiChatPendingAskGate>
      </I18nProvider>,
    );

    expect(screen.getByRole('group', { name: 'Requests' })).toHaveAttribute(
      'data-orientation',
      'vertical',
    );
  });

  it('says approved requests wait on the last one left', async () => {
    useAiChatToolCallRequests.mockReturnValue([
      toAnsweredRequest('call-0'),
      toAnsweredRequest('call-1'),
      toPendingRequest(EMAIL_APPROVAL),
    ]);
    setDisplayedMessages([
      {
        id: 'assistant-1',
        role: 'assistant',
        parts: [
          buildQueuedApprovalPart('call-0'),
          buildQueuedApprovalPart('call-1'),
        ],
      },
    ]);

    renderGate();

    await userEvent.hover(screen.getByRole('group', { name: 'Requests' }));

    expect(
      await screen.findByText(
        'Approved requests run once this one is answered',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('3/3')).toBeInTheDocument();
    expect(
      screen.getByRole('group', { name: 'Tool call approval' }),
    ).toBeVisible();
  });

  it('moves on to the next request once the shown one is answered', async () => {
    const formRequest = {
      toolCallId: 'call-4',
      kind: 'form',
      fields: [{ name: 'closeDate', label: 'Close date', type: 'DATE' }],
    };

    mockPendingToolCalls([
      EMAIL_APPROVAL,
      { toolCallId: 'call-3', kind: 'question', question: QUESTION },
      formRequest,
    ]);

    const { rerender } = renderGate();

    await userEvent.click(screen.getByRole('button', { name: 'Next request' }));
    useAiChatToolCallRequests.mockReturnValue([
      toPendingRequest(EMAIL_APPROVAL),
      toAnsweredRequest('call-3'),
      toPendingRequest(formRequest),
    ]);
    rerender(
      <I18nProvider i18n={i18n}>
        <AiChatPendingAskGate>
          <textarea aria-label="Message" />
        </AiChatPendingAskGate>
      </I18nProvider>,
    );

    expect(screen.getByText('3/3')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Form' })).toBeVisible();
  });

  it('keeps an answered request in the stack to review it', async () => {
    useAiChatToolCallRequests.mockReturnValue([
      toAnsweredRequest('call-1'),
      toPendingRequest(EMAIL_APPROVAL),
    ]);

    renderGate();

    expect(screen.getByText('2/2')).toBeInTheDocument();
    expect(
      screen.getByRole('group', { name: 'Tool call approval' }),
    ).toBeVisible();

    await userEvent.click(
      screen.getByRole('button', { name: 'Previous request' }),
    );

    expect(screen.getByText('1/2')).toBeInTheDocument();
    expect(
      screen.getByRole('group', { name: 'Answered request' }),
    ).toBeVisible();
    expect(
      screen.queryByRole('group', { name: 'Tool call approval' }),
    ).toBeNull();
  });

  it('keeps the deck for the record approvals left once another request of the step is answered', () => {
    useAiChatToolCallRequests.mockReturnValue([
      toAnsweredRequest('call-1'),
      toPendingRequest(RECORD_APPROVAL),
      toPendingRequest({ ...RECORD_APPROVAL, toolCallId: 'call-6' }),
    ]);

    renderGate();

    expect(
      screen.getByRole('group', { name: 'Record approvals' }),
    ).toBeVisible();
  });

  it('shows the last record approval on its own card once the other requests are answered', async () => {
    useAiChatToolCallRequests.mockReturnValue([
      toAnsweredRequest('call-1'),
      toPendingRequest(RECORD_APPROVAL),
    ]);
    setDisplayedMessages([
      {
        id: 'assistant-1',
        role: 'assistant',
        parts: [buildQueuedApprovalPart('call-1')],
      },
    ]);

    renderGate();

    expect(
      screen.getByRole('group', { name: 'Tool call approval' }),
    ).toBeVisible();
    await userEvent.hover(screen.getByRole('group', { name: 'Requests' }));

    expect(
      await screen.findByText(
        'Approved requests run once this one is answered',
      ),
    ).toBeInTheDocument();
  });

  it.each([
    { approval: EMAIL_APPROVAL, field: 'Email body' },
    { approval: APP_TOOL_APPROVAL, field: 'App draft' },
  ])(
    'keeps the edited $field once the question beside it is answered',
    async ({ approval, field }) => {
      mockPendingToolCalls([
        approval,
        { toolCallId: 'call-3', kind: 'question', question: QUESTION },
      ]);

      const { rerender } = renderGate();

      await userEvent.type(
        screen.getByRole('textbox', { name: field }),
        'See you Monday',
      );
      useAiChatToolCallRequests.mockReturnValue([
        toPendingRequest(approval),
        toAnsweredRequest('call-3'),
      ]);
      rerender(
        <I18nProvider i18n={i18n}>
          <AiChatPendingAskGate>
            <textarea aria-label="Message" />
          </AiChatPendingAskGate>
        </I18nProvider>,
      );

      expect(screen.getByRole('textbox', { name: field })).toHaveValue(
        'See you Monday',
      );
      expect(screen.getByRole('textbox', { name: 'Message' })).toBeVisible();
    },
  );

  it('opens another conversation on its oldest request', async () => {
    mockPendingToolCalls([
      EMAIL_APPROVAL,
      { toolCallId: 'call-3', kind: 'question', question: QUESTION },
    ]);

    const { rerender } = renderGate();

    await userEvent.click(screen.getByRole('button', { name: 'Next request' }));

    displayedThreadId = 'thread-2';
    mockPendingToolCalls([
      { toolCallId: 'call-5', kind: 'question', question: QUESTION },
      EMAIL_APPROVAL,
    ]);
    rerender(
      <I18nProvider i18n={i18n}>
        <AiChatPendingAskGate>
          <textarea aria-label="Message" />
        </AiChatPendingAskGate>
      </I18nProvider>,
    );

    expect(screen.getByText('1/2')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Questions' })).toBeVisible();
  });

  it('opens a later batch of requests on its oldest one', async () => {
    mockPendingToolCalls([
      EMAIL_APPROVAL,
      { toolCallId: 'call-3', kind: 'question', question: QUESTION },
    ]);

    const { rerender } = renderGate();
    const rerenderGate = () =>
      rerender(
        <I18nProvider i18n={i18n}>
          <AiChatPendingAskGate>
            <textarea aria-label="Message" />
          </AiChatPendingAskGate>
        </I18nProvider>,
      );

    await userEvent.click(screen.getByRole('button', { name: 'Next request' }));
    mockPendingToolCalls([]);
    rerenderGate();
    mockPendingToolCalls([
      { toolCallId: 'call-6', kind: 'question', question: QUESTION },
      { ...EMAIL_APPROVAL, toolCallId: 'call-7' },
    ]);
    rerenderGate();

    expect(screen.getByText('1/2')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Questions' })).toBeVisible();
  });

  it('shows the composer once nothing is pending', () => {
    mockPendingToolCalls([]);

    renderGate();

    expect(screen.getByRole('textbox', { name: 'Message' })).toBeVisible();
    expect(screen.queryByRole('group')).toBeNull();
  });
});
