import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getDefaultStore } from 'jotai';
import { type ReactElement } from 'react';
import {
  ASK_QUESTION_TOOL_NAME,
  type AskQuestionItem,
  type ExtendedUIMessage,
  type ProposedToolCall,
  type RequestFormField,
} from 'twenty-shared/ai';
import { Dropdown } from 'twenty-ui/components/navigation';

import { aiChatComposerDraftsState } from '@/ai-chat/states/composer/aiChatComposerDraftsState';
import { aiChatThreadDisplayedMessagesFamilyState } from '@/ai-chat/states/display/aiChatThreadDisplayedMessagesFamilyState';
import { AiChatPendingAskGate } from '@/ai-chat/tool-calls/components/AiChatPendingAskGate';
import { aiChatRecordApprovalAnsweringToolCallIdsFamilyState } from '@/ai-chat/tool-calls/states/aiChatRecordApprovalAnsweringToolCallIdsFamilyState';
import { aiChatRecordApprovalCardSelectionFamilyState } from '@/ai-chat/tool-calls/states/aiChatRecordApprovalCardSelectionFamilyState';
import { aiChatRequestCardSelectionFamilyState } from '@/ai-chat/tool-calls/states/aiChatRequestCardSelectionFamilyState';
import { type AiChatPendingQuestion } from '@/ai-chat/tool-calls/types/AiChatPendingQuestion';
import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';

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
    pager,
  }: {
    pendingQuestion: AiChatPendingQuestion;
    pager?: ReactElement;
  }) => (
    <div role="group" aria-label="Questions">
      {pendingQuestion.question.question}
      {pager}
    </div>
  ),
}));
jest.mock('@/ai-chat/tool-calls/components/AiChatFormCard', () => ({
  AiChatFormCard: ({ fields }: { fields: RequestFormField[] }) => (
    <div role="group" aria-label="Form">
      {fields[0].label}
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
  messageId: 'message-1',
  toolCallId: pendingToolCall.toolCallId,
  pendingToolCall,
});

const toAnsweredRequest = (toolCallId: string) => ({
  status: 'answered',
  messageId: 'message-1',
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

const getComposer = () =>
  screen
    .getByRole('textbox', { name: 'Message' })
    .closest('[data-approval-composer]');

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
    getDefaultStore().set(
      aiChatRequestCardSelectionFamilyState.atomFamily({
        threadId: 'thread-1',
      }),
      { toolCallId: null, isAnsweredWhenPicked: false },
    );
    getDefaultStore().set(
      aiChatRecordApprovalCardSelectionFamilyState.atomFamily({
        threadId: 'thread-1',
      }),
      { index: 0, pendingToolCallIdsWhenPicked: [] },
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

    const approval = screen.getByRole('group', { name: 'Tool call approval' });
    expect(approval).toBeVisible();
    expect(approval).not.toContainElement(
      screen.getByRole('group', { name: 'Requests' }),
    );
    expect(screen.getByText('1/2')).toBeVisible();
    expect(screen.queryByRole('group', { name: 'Questions' })).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Previous request' }),
    ).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Next request' }));

    expect(screen.getByText('2/2')).toBeVisible();
    expect(
      screen.getByRole('group', { name: 'Questions' }),
    ).not.toContainElement(screen.getByRole('group', { name: 'Requests' }));
    expect(
      screen.queryByRole('group', { name: 'Tool call approval' }),
    ).toBeNull();
    expect(screen.queryByRole('textbox', { name: 'Message' })).toBeNull();
  });

  it('keeps question navigation independent of the approval stack', async () => {
    mockPendingToolCalls([
      EMAIL_APPROVAL,
      { toolCallId: 'question-1', kind: 'question', question: QUESTION },
      {
        toolCallId: 'question-2',
        kind: 'question',
        question: { ...QUESTION, question: 'Which day?' },
      },
    ]);

    renderGate();

    const requests = screen.getByRole('group', { name: 'Requests' });
    expect(requests).toHaveTextContent('1/2');
    await userEvent.click(screen.getByRole('button', { name: 'Next request' }));
    expect(
      screen.getByRole('button', { name: 'Previous question' }),
    ).toBeDisabled();
    await userEvent.click(
      screen.getByRole('button', { name: 'Next question' }),
    );
    expect(screen.getByRole('group', { name: 'Questions' })).toHaveTextContent(
      'Which day?',
    );
    expect(requests).toHaveTextContent('2/2');

    await userEvent.click(
      screen.getByRole('button', { name: 'Previous request' }),
    );
    expect(
      screen.getByRole('group', { name: 'Tool call approval' }),
    ).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Next request' }));
    expect(screen.getByRole('group', { name: 'Questions' })).toHaveTextContent(
      'Which day?',
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Previous question' }),
    );
    expect(screen.getByRole('group', { name: 'Questions' })).toHaveTextContent(
      'Which plan?',
    );
    expect(requests).toHaveTextContent('2/2');
  });

  it('shows only question controls when the batch contains just questions', () => {
    mockPendingToolCalls([
      { toolCallId: 'question-1', kind: 'question', question: QUESTION },
      { toolCallId: 'question-2', kind: 'question', question: QUESTION },
    ]);

    renderGate();

    expect(screen.queryByRole('group', { name: 'Requests' })).toBeNull();
    expect(
      screen.getByRole('group', { name: 'Question navigation' }),
    ).toHaveTextContent('1/2');
  });

  it('can revisit an answered question without leaving the widget', async () => {
    useAiChatToolCallRequests.mockReturnValue([
      {
        status: 'answered',
        messageId: 'message-1',
        toolCallId: 'question-1',
        toolPart: {
          type: `tool-${ASK_QUESTION_TOOL_NAME}`,
          toolCallId: 'question-1',
        },
      },
      toPendingRequest({
        toolCallId: 'question-2',
        kind: 'question',
        question: QUESTION,
      }),
      toPendingRequest(EMAIL_APPROVAL),
    ]);

    renderGate();

    const requests = screen.getByRole('group', { name: 'Requests' });
    expect(requests).toHaveTextContent('1/2');
    expect(
      screen.getByRole('group', { name: 'Question navigation' }),
    ).toHaveTextContent('2/2');
    await userEvent.click(
      screen.getByRole('button', { name: 'Previous question' }),
    );
    expect(
      screen.getByRole('group', { name: 'Answered request' }),
    ).toHaveTextContent('question-1');
    expect(requests).toHaveTextContent('1/2');
    await userEvent.click(
      screen.getByRole('button', { name: 'Next question' }),
    );
    expect(screen.getByRole('group', { name: 'Questions' })).toBeVisible();
  });

  it('keeps questions from separate messages in separate widgets', () => {
    useAiChatToolCallRequests.mockReturnValue([
      toPendingRequest({
        toolCallId: 'question-1',
        kind: 'question',
        question: QUESTION,
      }),
      {
        ...toPendingRequest({
          toolCallId: 'question-2',
          kind: 'question',
          question: QUESTION,
        }),
        messageId: 'message-2',
      },
    ]);

    renderGate();

    expect(screen.getByRole('group', { name: 'Requests' })).toHaveTextContent(
      '1/2',
    );
    expect(
      screen.queryByRole('group', { name: 'Question navigation' }),
    ).toBeNull();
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
    expect(getComposer()).toHaveAttribute('data-compact-composer');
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
    expect(getComposer()).not.toHaveAttribute('data-compact-composer');

    await userEvent.click(input);
    await userEvent.keyboard('{Escape}');
    expect(input).toHaveValue('a');
    expect(getComposer()).not.toHaveAttribute('data-compact-composer');

    await userEvent.clear(input);
    expect(getComposer()).not.toHaveAttribute('data-compact-composer');
    await userEvent.keyboard('{Escape}');
    expect(getComposer()).toHaveAttribute('data-compact-composer');
  });

  it('keeps focus in the open composer when paging in either direction', async () => {
    mockPendingToolCalls([APP_TOOL_APPROVAL, EMAIL_APPROVAL]);

    renderGate();

    const input = screen.getByRole('textbox', { name: 'Message' });

    await userEvent.click(input);
    await userEvent.click(screen.getByRole('button', { name: 'Next request' }));

    expect(screen.getByText('2/2')).toBeVisible();
    expect(input).toHaveFocus();
    expect(getComposer()).not.toHaveAttribute('data-compact-composer');

    await userEvent.click(
      screen.getByRole('button', { name: 'Previous request' }),
    );

    expect(screen.getByText('1/2')).toBeVisible();
    expect(input).toHaveFocus();
    expect(getComposer()).not.toHaveAttribute('data-compact-composer');

    await userEvent.click(document.body);
    expect(getComposer()).toHaveAttribute('data-compact-composer');
  });

  it('keeps focus in the message editor when a composer action is pressed', async () => {
    mockPendingToolCalls([EMAIL_APPROVAL]);

    render(
      <I18nProvider i18n={i18n}>
        <AiChatPendingAskGate>
          <textarea aria-label="Message" />
          <button type="button">Attach files</button>
        </AiChatPendingAskGate>
      </I18nProvider>,
    );

    const input = screen.getByRole('textbox', { name: 'Message' });
    await userEvent.click(input);
    await userEvent.pointer({
      keys: '[MouseLeft>]',
      target: screen.getByRole('button', { name: 'Attach files' }),
    });

    expect(input).toHaveFocus();
    expect(getComposer()).not.toHaveAttribute('data-compact-composer');
  });

  it('lets a composer action take focus when nothing is pending', async () => {
    mockPendingToolCalls([]);

    render(
      <I18nProvider i18n={i18n}>
        <AiChatPendingAskGate>
          <textarea aria-label="Message" />
          <button type="button">Attach files</button>
        </AiChatPendingAskGate>
      </I18nProvider>,
    );

    await userEvent.click(screen.getByRole('textbox', { name: 'Message' }));
    await userEvent.pointer({
      keys: '[MouseLeft>]',
      target: screen.getByRole('button', { name: 'Attach files' }),
    });

    expect(screen.getByRole('button', { name: 'Attach files' })).toHaveFocus();
  });

  it('keeps the composer expanded while a menu opened from it has focus', async () => {
    mockPendingToolCalls([EMAIL_APPROVAL]);

    render(
      <I18nProvider i18n={i18n}>
        <AiChatPendingAskGate>
          <textarea aria-label="Message" />
          <DropdownRoot dropdownId="add-menu" type="menu">
            <Dropdown.Trigger>Add</Dropdown.Trigger>
            <Dropdown.Content aria-label="Add">
              <Dropdown.ActionItem>Attach files</Dropdown.ActionItem>
            </Dropdown.Content>
          </DropdownRoot>
        </AiChatPendingAskGate>
      </I18nProvider>,
    );

    await userEvent.click(screen.getByRole('textbox', { name: 'Message' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));

    await waitFor(() =>
      expect(
        screen.getByRole('menuitem', { name: 'Attach files' }),
      ).toHaveFocus(),
    );
    expect(getComposer()).not.toHaveAttribute('data-compact-composer');

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('menuitem')).toBeNull());
    expect(getComposer()).not.toHaveAttribute('data-compact-composer');

    await userEvent.click(document.body);
    expect(getComposer()).toHaveAttribute('data-compact-composer');
  });

  it.each([4, 15])(
    'keeps the composer expanded through all %i requests while editing',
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
        expect(getComposer()).not.toHaveAttribute('data-compact-composer');
        expect(pager).toHaveTextContent(`${index}/${count}`);
        expect(input).toHaveFocus();
        if (index < count) {
          await user.click(
            screen.getByRole('button', { name: 'Next request' }),
          );
        }
      }

      await user.keyboard('{Escape}');
      expect(getComposer()).toHaveAttribute('data-compact-composer');
      expect(pager).toHaveTextContent(`${count}/${count}`);
    },
  );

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

    expect(getComposer()).not.toHaveAttribute('data-compact-composer');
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

  it('pages record approvals from the composer', async () => {
    mockPendingToolCalls([
      RECORD_APPROVAL,
      {
        ...RECORD_APPROVAL,
        toolCallId: 'call-7',
        proposal: { ...RECORD_APPROVAL.proposal, template: 'recordUpdate' },
      },
    ]);

    renderGate();

    expect(
      screen.getByRole('group', { name: 'Record approvals' }),
    ).not.toContainElement(
      screen.getByRole('button', { name: 'Next approval' }),
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Next approval' }),
    );
    expect(screen.getByText('2/2')).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Message' })).toBeVisible();
  });

  it('keeps its place in the record deck while and after the picked card is answered', async () => {
    const [firstCompanyApproval, secondCompanyApproval] = [
      'call-7',
      'call-8',
    ].map((toolCallId) => ({
      ...RECORD_APPROVAL,
      toolCallId,
      proposal: { ...RECORD_APPROVAL.proposal, template: 'recordUpdate' },
    }));
    const taskApproval = {
      ...RECORD_APPROVAL,
      toolCallId: 'call-9',
      proposal: { ...RECORD_APPROVAL.proposal, template: 'recordDelete' },
    };
    const buildGate = () => (
      <I18nProvider i18n={i18n}>
        <AiChatPendingAskGate>
          <textarea aria-label="Message" />
        </AiChatPendingAskGate>
      </I18nProvider>
    );
    mockPendingToolCalls([
      RECORD_APPROVAL,
      firstCompanyApproval,
      secondCompanyApproval,
      taskApproval,
    ]);

    const { rerender } = render(buildGate());

    await userEvent.click(
      screen.getByRole('button', { name: 'Next approval' }),
    );
    expect(screen.getByText('2/3')).toBeVisible();

    mockPendingToolCalls([
      RECORD_APPROVAL,
      secondCompanyApproval,
      taskApproval,
    ]);
    rerender(buildGate());
    expect(screen.getByText('2/3')).toBeVisible();

    mockPendingToolCalls([RECORD_APPROVAL, taskApproval]);
    rerender(buildGate());
    expect(screen.getByText('2/2')).toBeVisible();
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
