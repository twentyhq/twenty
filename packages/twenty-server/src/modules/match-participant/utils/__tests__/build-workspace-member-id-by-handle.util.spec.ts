import { buildWorkspaceMemberIdByHandle } from 'src/modules/match-participant/utils/build-workspace-member-id-by-handle.util';

const ada = {
  id: 'ada-member-id',
  userId: 'ada-user-id',
  userEmail: 'ada@acme.com',
};
const bob = {
  id: 'bob-member-id',
  userId: 'bob-user-id',
  userEmail: 'bob@acme.com',
};

const userWorkspaces = [
  { id: 'ada-user-workspace-id', userId: 'ada-user-id' },
  { id: 'bob-user-workspace-id', userId: 'bob-user-id' },
];

describe('buildWorkspaceMemberIdByHandle', () => {
  it('should map login emails, connected account handles and aliases to their member, lowercased', () => {
    expect(
      buildWorkspaceMemberIdByHandle({
        workspaceMembers: [{ ...ada, userEmail: 'Ada@Acme.com' }],
        connectedAccounts: [
          {
            handle: 'Ada.Personal@gmail.com',
            handleAliases: ['ADA@acme.io'],
            userWorkspaceId: 'ada-user-workspace-id',
          },
        ],
        userWorkspaces,
      }),
    ).toEqual(
      new Map([
        ['ada.personal@gmail.com', 'ada-member-id'],
        ['ada@acme.io', 'ada-member-id'],
        ['ada@acme.com', 'ada-member-id'],
      ]),
    );
  });

  it('should leave out a handle connected by several members', () => {
    expect(
      buildWorkspaceMemberIdByHandle({
        workspaceMembers: [ada, bob],
        connectedAccounts: [
          {
            handle: 'sales@acme.com',
            handleAliases: null,
            userWorkspaceId: 'ada-user-workspace-id',
          },
          {
            handle: 'bob.personal@gmail.com',
            handleAliases: ['sales@acme.com'],
            userWorkspaceId: 'bob-user-workspace-id',
          },
        ],
        userWorkspaces,
      }).get('sales@acme.com'),
    ).toBeUndefined();
  });

  it('should keep a handle connected twice by the same member', () => {
    expect(
      buildWorkspaceMemberIdByHandle({
        workspaceMembers: [ada],
        connectedAccounts: [
          {
            handle: 'ada@acme.io',
            handleAliases: null,
            userWorkspaceId: 'ada-user-workspace-id',
          },
          {
            handle: 'ada.personal@gmail.com',
            handleAliases: ['ada@acme.io'],
            userWorkspaceId: 'ada-user-workspace-id',
          },
        ],
        userWorkspaces,
      }).get('ada@acme.io'),
    ).toBe('ada-member-id');
  });

  it("should link a member's login email to them even when another member connected it", () => {
    expect(
      buildWorkspaceMemberIdByHandle({
        workspaceMembers: [ada, bob],
        connectedAccounts: [
          {
            handle: 'ada@acme.com',
            handleAliases: null,
            userWorkspaceId: 'bob-user-workspace-id',
          },
        ],
        userWorkspaces,
      }).get('ada@acme.com'),
    ).toBe('ada-member-id');
  });

  it('should skip accounts whose user is not a member of the workspace', () => {
    expect(
      buildWorkspaceMemberIdByHandle({
        workspaceMembers: [ada],
        connectedAccounts: [
          {
            handle: 'bob@acme.io',
            handleAliases: null,
            userWorkspaceId: 'bob-user-workspace-id',
          },
        ],
        userWorkspaces,
      }).get('bob@acme.io'),
    ).toBeUndefined();
  });
});
