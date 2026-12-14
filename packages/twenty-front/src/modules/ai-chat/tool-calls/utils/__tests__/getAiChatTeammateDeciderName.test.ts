import { i18n } from '@lingui/core';

import { getAiChatTeammateDeciderName } from '@/ai-chat/tool-calls/utils/getAiChatTeammateDeciderName';

const JULIA = {
  id: 'member-julia',
  name: { firstName: 'Julia', lastName: 'Martin' },
  userEmail: 'julia@example.com',
};

describe('getAiChatTeammateDeciderName', () => {
  beforeAll(() => {
    i18n.load('en', {});
    i18n.activate('en');
  });

  it.each<{
    description: string;
    decidedByWorkspaceMemberId: string | undefined;
    expected: string | undefined;
  }>([
    {
      description: 'names the teammate who decided',
      decidedByWorkspaceMemberId: 'member-julia',
      expected: 'Julia Martin',
    },
    {
      description: 'does not name me on what I decided',
      decidedByWorkspaceMemberId: 'member-me',
      expected: undefined,
    },
    {
      description: 'names nobody when nobody decided',
      decidedByWorkspaceMemberId: undefined,
      expected: undefined,
    },
    {
      description: 'falls back to a former member when the decider left',
      decidedByWorkspaceMemberId: 'member-gone',
      expected: 'Former member',
    },
  ])('$description', ({ decidedByWorkspaceMemberId, expected }) => {
    expect(
      getAiChatTeammateDeciderName({
        decidedByWorkspaceMemberId,
        currentWorkspaceMemberId: 'member-me',
        workspaceMembers: [JULIA],
      }),
    ).toBe(expected);
  });
});
