import { AiChatTestInstance } from '@/ai-chat/testing/AiChatTestInstance';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import { type ToolUIPart } from 'ai';
import { Provider as JotaiProvider } from 'jotai';

import { AiChatFormStatusRenderer } from '@/ai-chat/tool-calls/components/AiChatFormStatusRenderer';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';

const renderSubmittedForm = (decidedByWorkspaceMemberId: string) =>
  render(
    <JotaiProvider store={jotaiStore}>
      <I18nProvider i18n={i18n}>
        <AiChatTestInstance>
          <AiChatFormStatusRenderer
            toolPart={
              {
                type: 'tool-request_form',
                toolCallId: 'call-1',
                state: 'output-available',
                input: { fields: [] },
                output: {
                  success: true,
                  result: {
                    status: 'answered',
                    values: {},
                    decidedByWorkspaceMemberId,
                  },
                },
              } as ToolUIPart
            }
            isStreaming={false}
          />
        </AiChatTestInstance>
      </I18nProvider>
    </JotaiProvider>,
  );

describe('AiChatFormStatusRenderer', () => {
  beforeEach(() => {
    resetJotaiStore();
    jotaiStore.set(currentWorkspaceMemberState.atom, {
      ...mockedWorkspaceMemberData,
      id: 'member-me',
    });
    jotaiStore.set(currentWorkspaceMembersState.atom, [
      {
        id: 'member-julia',
        userId: 'user-julia',
        name: { firstName: 'Julia', lastName: 'Martin' },
        colorScheme: 'Light',
        locale: 'en',
        userEmail: 'julia@example.com',
        avatarUrl: null,
      },
    ]);
  });

  it('names the teammate who filled in the form', () => {
    renderSubmittedForm('member-julia');

    expect(
      screen.getByText('Form filled in by Julia Martin'),
    ).toBeInTheDocument();
  });

  it('does not name me on a form I filled in', () => {
    renderSubmittedForm('member-me');

    expect(screen.getByText('Request form')).toBeInTheDocument();
  });
});
