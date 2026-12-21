import { ConnectedAccountProvider } from 'twenty-shared/types';

import { buildWorkspaceMemberIdByHandle } from 'src/modules/match-participant/utils/build-workspace-member-id-by-handle.util';

describe('buildWorkspaceMemberIdByHandle', () => {
  const membersById = {
    workspaceMembers: [
      { id: 'jane', userEmail: 'Jane@work.test', deletedAt: null },
      { id: 'tim', userEmail: 'tim@work.test', deletedAt: null },
    ],
    idByUserWorkspaceId: { first: 'jane', second: 'tim' },
  };
  const mailbox = {
    userWorkspaceId: 'first',
    provider: ConnectedAccountProvider.GOOGLE,
    handle: 'Personal@Gmail.com',
    memberEmailAliases: ['alias@work.test', 'TIM@work.test'],
  };

  it('gives login emails precedence and accepts repeat claims by the same member', () => {
    const members = buildWorkspaceMemberIdByHandle({
      ...membersById,
      connectedAccounts: [mailbox, { ...mailbox, handle: 'ALIAS@work.test' }],
    });

    expect(Object.fromEntries(members)).toEqual({
      'jane@work.test': 'jane',
      'tim@work.test': 'tim',
      'personal@gmail.com': 'jane',
      'alias@work.test': 'jane',
    });
  });

  it('excludes a shared inbox even if a member can send as that address', () => {
    const members = buildWorkspaceMemberIdByHandle({
      ...membersById,
      connectedAccounts: [
        mailbox,
        {
          ...mailbox,
          provider: ConnectedAccountProvider.EMAIL_GROUP,
          handle: 'ALIAS@work.test',
          memberEmailAliases: null,
        },
      ],
    });

    expect(members.has('alias@work.test')).toBe(false);
  });
});
