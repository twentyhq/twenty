import { buildWorkspaceMemberIdByHandleForBackfill } from 'src/database/commands/upgrade-version-command/2-75/utils/build-workspace-member-id-by-handle-for-backfill.util';

const ada = { id: 'ada-member-id', userId: 'ada-user-id', userEmail: 'Ada@acme.com' };
const bob = { id: 'bob-member-id', userId: 'bob-user-id', userEmail: 'bob@acme.com' };

describe('buildWorkspaceMemberIdByHandleForBackfill', () => {
  it('should map login emails, account handles and aliases to their member, lowercased', () => {
    expect(
      buildWorkspaceMemberIdByHandleForBackfill({
        workspaceMembers: [ada],
        connectedAccounts: [
          {
            handle: 'Ada.Personal@gmail.com',
            handleAliases: ['ADA@acme.io'],
            userId: 'ada-user-id',
          },
        ],
      }),
    ).toEqual(
      new Map([
        ['ada.personal@gmail.com', 'ada-member-id'],
        ['ada@acme.io', 'ada-member-id'],
        ['ada@acme.com', 'ada-member-id'],
      ]),
    );
  });

  it('should leave out a handle connected by several members and keep login emails first', () => {
    const workspaceMemberIdByHandle = buildWorkspaceMemberIdByHandleForBackfill({
      workspaceMembers: [ada, bob],
      connectedAccounts: [
        { handle: 'sales@acme.com', handleAliases: null, userId: 'ada-user-id' },
        {
          handle: 'ada@acme.com',
          handleAliases: ['sales@acme.com'],
          userId: 'bob-user-id',
        },
      ],
    });

    expect(workspaceMemberIdByHandle.get('sales@acme.com')).toBeUndefined();
    expect(workspaceMemberIdByHandle.get('ada@acme.com')).toBe('ada-member-id');
  });
});
