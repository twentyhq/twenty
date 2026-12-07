import { AiChatTestInstance } from '@/ai-chat/testing/AiChatTestInstance';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import { type ToolUIPart } from 'ai';
import { Provider as JotaiProvider } from 'jotai';

import { AiChatQuestionStatusRenderer } from '@/ai-chat/tool-calls/components/AiChatQuestionStatusRenderer';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';

const QUESTION = {
  header: 'Plan',
  question: 'Which plan?',
  options: [{ label: 'Pro' }, { label: 'Team' }],
};

const renderAnsweredQuestion = (decidedByWorkspaceMemberId: string) =>
  render(
    <JotaiProvider store={jotaiStore}>
      <I18nProvider i18n={i18n}>
        <AiChatTestInstance>
          <AiChatQuestionStatusRenderer
            toolPart={
              {
                type: 'tool-ask_question',
                toolCallId: 'call-1',
                state: 'output-available',
                input: QUESTION,
                output: {
                  success: true,
                  result: {
                    question: QUESTION,
                    status: 'answered',
                    answer: { selectedOptionIndices: [0] },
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

describe('AiChatQuestionStatusRenderer', () => {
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

  it('names the teammate who answered the question', () => {
    renderAnsweredQuestion('member-julia');

    expect(
      screen.getByText('Question answered by Julia Martin:'),
    ).toBeInTheDocument();
  });

  it('does not name me on a question I answered', () => {
    renderAnsweredQuestion('member-me');

    expect(screen.getByText('Question answered:')).toBeInTheDocument();
  });
});
