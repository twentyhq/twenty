import { AiChatTestInstance } from '@/ai-chat/testing/AiChatTestInstance';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import { type ToolUIPart } from 'ai';
import { Provider as JotaiProvider } from 'jotai';

import { aiChatThreadDisplayedMessagesFamilyState } from '@/ai-chat/states/display/aiChatThreadDisplayedMessagesFamilyState';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { AiChatToolCallApprovalStatusRenderer } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalStatusRenderer';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { type WorkspaceMember } from '@/workspace-member/types/WorkspaceMember';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';

jest.mock('@/ai/hooks/useToolDisplayContext', () => ({
  useToolDisplayContext: () => ({
    labelByName: new Map(),
    indexByName: new Map(),
    objectMetadataItems: [],
  }),
}));

const renderStatus = (
  toolPart: Partial<ToolUIPart>,
  { isInRequestStack = false }: { isInRequestStack?: boolean } = {},
) =>
  render(
    <JotaiProvider store={jotaiStore}>
      <I18nProvider i18n={i18n}>
        <AiChatTestInstance>
          <AiChatToolCallApprovalStatusRenderer
            toolPart={
              {
                type: 'tool-propose_tool_call',
                toolCallId: 'call-1',
                ...toolPart,
              } as ToolUIPart
            }
            isStreaming={false}
            isInRequestStack={isInRequestStack}
          />
        </AiChatTestInstance>
      </I18nProvider>
    </JotaiProvider>,
  );

const PROPOSAL = {
  toolName: 'update_one_company',
  toolLabel: 'Update Company',
  summary: 'Rename Acme',
  arguments: {},
  template: 'generic',
};

const renderDecidedStatus = ({
  status,
  decidedByWorkspaceMemberId,
  isInRequestStack,
}: {
  status: 'queued' | 'approved' | 'rejected' | 'failed' | 'conflict';
  decidedByWorkspaceMemberId: string;
  isInRequestStack?: boolean;
}) =>
  renderStatus(
    {
      state: 'output-available',
      input: {
        toolName: 'update_one_company',
        arguments: {},
        summary: 'Rename',
      },
      output: {
        success: true,
        result: { status, decidedByWorkspaceMemberId, proposal: PROPOSAL },
      },
    },
    { isInRequestStack },
  );

const buildApprovalPart = ({
  toolCallId,
  status,
}: {
  toolCallId: string;
  status: string;
}) => ({
  type: 'tool-propose_tool_call' as const,
  toolCallId,
  state: 'output-available' as const,
  input: { toolName: 'update_one_company', arguments: {}, summary: 'Rename' },
  output: { success: true, result: { status, proposal: PROPOSAL } },
});

const setTeammateJulia = (
  name: WorkspaceMember['name'] = { firstName: 'Julia', lastName: 'Martin' },
) => {
  jotaiStore.set(currentWorkspaceMemberState.atom, {
    ...mockedWorkspaceMemberData,
    id: 'member-me',
  });
  jotaiStore.set(currentWorkspaceMembersState.atom, [
    {
      id: 'member-julia',
      userId: 'user-julia',
      name,
      colorScheme: 'Light',
      locale: 'en',
      userEmail: 'julia@example.com',
      avatarUrl: null,
    },
  ]);
};

describe('AiChatToolCallApprovalStatusRenderer', () => {
  beforeEach(() => {
    resetJotaiStore();
  });

  it('says a call I approved waits for the rest of its batch', () => {
    jotaiStore.set(currentWorkspaceMemberState.atom, {
      ...mockedWorkspaceMemberData,
      id: 'member-me',
    });

    renderDecidedStatus({
      status: 'queued',
      decidedByWorkspaceMemberId: 'member-me',
    });

    expect(
      screen.getByText('Approved, runs once every request is answered'),
    ).toBeInTheDocument();
    expect(screen.getByText('Rename Acme')).toBeInTheDocument();
  });

  it('shows a queued call of a step still waiting in the request stack, not in the thread', () => {
    jotaiStore.set(currentWorkspaceMemberState.atom, {
      ...mockedWorkspaceMemberData,
      id: 'member-me',
    });
    jotaiStore.set(
      aiChatThreadDisplayedMessagesFamilyState.atomFamily({
        threadId: jotaiStore.get(newAiChatThreadIdState.atom),
      }),
      [
        {
          id: 'assistant-1',
          role: 'assistant',
          parts: [
            buildApprovalPart({ toolCallId: 'call-1', status: 'queued' }),
            buildApprovalPart({ toolCallId: 'call-2', status: 'pending' }),
          ],
        },
      ],
    );

    const { unmount } = renderDecidedStatus({
      status: 'queued',
      decidedByWorkspaceMemberId: 'member-me',
    });

    expect(
      screen.queryByText('Approved, runs once every request is answered'),
    ).toBeNull();

    unmount();
    renderDecidedStatus({
      status: 'queued',
      decidedByWorkspaceMemberId: 'member-me',
      isInRequestStack: true,
    });

    expect(
      screen.getByText('Approved, runs once every request is answered'),
    ).toBeInTheDocument();
  });

  it('names the teammate who approved a waiting call', () => {
    setTeammateJulia();

    renderDecidedStatus({
      status: 'queued',
      decidedByWorkspaceMemberId: 'member-julia',
    });

    expect(
      screen.getByText(
        'Approved by Julia Martin, runs once every request is answered',
      ),
    ).toBeInTheDocument();
  });

  it.each([
    { status: 'approved' as const, message: 'Approved by Julia Martin' },
    { status: 'rejected' as const, message: 'Rejected by Julia Martin' },
    {
      status: 'failed' as const,
      message: 'Failed, approved by Julia Martin',
    },
    {
      status: 'conflict' as const,
      message: 'Not run: the record changed after Julia Martin approved',
    },
  ])('names the teammate who decided a $status call', ({ status, message }) => {
    setTeammateJulia();

    renderDecidedStatus({ status, decidedByWorkspaceMemberId: 'member-julia' });

    expect(screen.getByText(message)).toBeInTheDocument();
  });

  it('names a teammate without a name by their email', () => {
    setTeammateJulia({ firstName: '', lastName: '' });

    renderDecidedStatus({
      status: 'rejected',
      decidedByWorkspaceMemberId: 'member-julia',
    });

    expect(
      screen.getByText('Rejected by julia@example.com'),
    ).toBeInTheDocument();
  });

  it('does not name me on a call I rejected', () => {
    setTeammateJulia();

    renderDecidedStatus({
      status: 'rejected',
      decidedByWorkspaceMemberId: 'member-me',
    });

    expect(screen.getByText('Rejected')).toBeInTheDocument();
  });

  it('names a decider who left the workspace as a former member', () => {
    setTeammateJulia();

    renderDecidedStatus({
      status: 'rejected',
      decidedByWorkspaceMemberId: 'member-gone',
    });

    expect(screen.getByText('Rejected by Former member')).toBeInTheDocument();
  });

  it('explains why a call could not be proposed', () => {
    renderStatus({
      state: 'output-available',
      input: { toolName: 'drop_everything', arguments: {}, summary: 'Drop' },
      output: {
        success: false,
        error: 'Tool "drop_everything" is not available here.',
      },
    });

    expect(screen.getByText('Could not be proposed')).toBeInTheDocument();
    expect(
      screen.getByText('Tool "drop_everything" is not available here.'),
    ).toBeInTheDocument();
  });

  it('reports a call that failed when it was made', () => {
    renderStatus({
      state: 'output-error',
      input: { toolName: 'update_one_company', arguments: {}, summary: 'Fix' },
      errorText: 'Registry unavailable',
    });

    expect(screen.getByText('Could not be proposed')).toBeInTheDocument();
    expect(screen.getByText('Registry unavailable')).toBeInTheDocument();
  });

  it('names an approved call by its summary', () => {
    renderStatus({
      state: 'output-available',
      input: { toolName: 'send_email', arguments: {}, summary: 'Follow up' },
      output: {
        success: true,
        result: {
          status: 'approved',
          proposal: {
            toolName: 'draft_email',
            toolLabel: 'Send Email',
            summary: 'Follow up',
            arguments: {},
            template: 'email',
          },
        },
      },
    });

    expect(screen.getByText('Follow up')).toBeInTheDocument();
    expect(screen.queryByText('Approved')).not.toBeInTheDocument();
  });

  it.each([undefined, 'Wait for the signed quote'])(
    'names a rejected call by its summary (feedback: %s)',
    (feedback) => {
      renderStatus({
        state: 'output-available',
        input: { toolName: 'update_record', arguments: {}, summary: 'Move' },
        output: {
          success: true,
          result: {
            status: 'rejected',
            feedback,
            proposal: {
              toolName: 'update_record',
              toolLabel: 'Update Record',
              summary: 'Move the Acme renewal to won',
              arguments: {},
              template: 'generic',
            },
          },
        },
      });

      expect(screen.getByText('Rejected')).toBeInTheDocument();
      expect(
        screen.getByText('Move the Acme renewal to won'),
      ).toBeInTheDocument();
    },
  );
});
