import { AiChatTestInstance } from '@/ai-chat/testing/AiChatTestInstance';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import { type ToolUIPart } from 'ai';
import { Provider as JotaiProvider } from 'jotai';

import { aiChatThreadDisplayedMessagesFamilyState } from '@/ai-chat/states/display/aiChatThreadDisplayedMessagesFamilyState';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { AiChatPausingToolStatusRenderer } from '@/ai-chat/tool-calls/components/AiChatPausingToolStatusRenderer';
import { aiChatRecordApprovalAnsweringToolCallIdsFamilyState } from '@/ai-chat/tool-calls/states/aiChatRecordApprovalAnsweringToolCallIdsFamilyState';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';

jest.mock('@/ai/hooks/useToolDisplayContext', () => ({
  useToolDisplayContext: () => ({
    labelByName: new Map(),
    indexByName: new Map(),
    objectMetadataItems: [],
  }),
}));

const PROPOSAL = {
  toolName: 'update_one_company',
  toolLabel: 'Update Company',
  summary: 'Rename Acme',
  arguments: {},
  template: 'generic',
};

const RECORD_PROPOSAL = {
  toolName: 'update_person',
  toolLabel: 'Update person',
  summary: 'Ana',
  arguments: { id: 'person-1', city: 'Paris' },
  template: 'recordUpdate',
  objectNameSingular: 'person',
  recordId: 'person-1',
};

const QUEUED_MESSAGE = 'Approved, runs once every request is answered';

const buildApprovalPart = ({
  toolCallId,
  status,
  proposal = PROPOSAL,
}: {
  toolCallId: string;
  status: string;
  proposal?: typeof PROPOSAL | typeof RECORD_PROPOSAL;
}) => ({
  type: 'tool-propose_tool_call' as const,
  toolCallId,
  state: 'output-available' as const,
  input: { toolName: 'update_one_company', arguments: {}, summary: 'Rename' },
  output: {
    success: true,
    result: {
      status,
      decidedByWorkspaceMemberId: 'member-me',
      proposal,
    },
  },
});

const setDisplayedParts = (parts: ReturnType<typeof buildApprovalPart>[]) =>
  jotaiStore.set(
    aiChatThreadDisplayedMessagesFamilyState.atomFamily({
      threadId: jotaiStore.get(newAiChatThreadIdState.atom),
    }),
    [{ id: 'assistant-1', role: 'assistant', parts }],
  );

const renderQueuedStatus = ({ isInThread }: { isInThread: boolean }) =>
  render(
    <JotaiProvider store={jotaiStore}>
      <I18nProvider i18n={i18n}>
        <AiChatTestInstance>
          <AiChatPausingToolStatusRenderer
            toolPart={
              buildApprovalPart({
                toolCallId: 'call-1',
                status: 'queued',
              }) as ToolUIPart
            }
            isStreaming={false}
            isInThread={isInThread}
          />
        </AiChatTestInstance>
      </I18nProvider>
    </JotaiProvider>,
  );

describe('AiChatPausingToolStatusRenderer', () => {
  beforeEach(() => {
    resetJotaiStore();
    jotaiStore.set(currentWorkspaceMemberState.atom, {
      ...mockedWorkspaceMemberData,
      id: 'member-me',
    });
  });

  it('shows a queued call of a step still waiting in the request stack, not in the thread', () => {
    setDisplayedParts([
      buildApprovalPart({ toolCallId: 'call-1', status: 'queued' }),
      buildApprovalPart({ toolCallId: 'call-2', status: 'pending' }),
    ]);

    const { unmount } = renderQueuedStatus({ isInThread: true });

    expect(screen.queryByText(QUEUED_MESSAGE)).toBeNull();

    unmount();
    renderQueuedStatus({ isInThread: false });

    expect(screen.getByText(QUEUED_MESSAGE)).toBeInTheDocument();
  });

  it('shows a call the record approval deck answered in the thread while the deck reviews the rest', () => {
    setDisplayedParts(
      ['call-1', 'call-2', 'call-3'].map((toolCallId, index) =>
        buildApprovalPart({
          toolCallId,
          status: index === 0 ? 'queued' : 'pending',
          proposal: RECORD_PROPOSAL,
        }),
      ),
    );
    jotaiStore.set(
      aiChatRecordApprovalAnsweringToolCallIdsFamilyState.atomFamily({
        threadId: jotaiStore.get(newAiChatThreadIdState.atom),
      }),
      ['call-1'],
    );

    renderQueuedStatus({ isInThread: true });

    expect(screen.getByText(QUEUED_MESSAGE)).toBeInTheDocument();
  });

  it('shows a call in the thread once its step waits on nothing', () => {
    setDisplayedParts([
      buildApprovalPart({ toolCallId: 'call-1', status: 'queued' }),
      buildApprovalPart({ toolCallId: 'call-2', status: 'approved' }),
    ]);

    renderQueuedStatus({ isInThread: true });

    expect(screen.getByText(QUEUED_MESSAGE)).toBeInTheDocument();
  });
});
