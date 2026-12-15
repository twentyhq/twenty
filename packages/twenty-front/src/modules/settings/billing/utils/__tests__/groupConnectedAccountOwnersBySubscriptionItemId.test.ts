import { groupConnectedAccountOwnersBySubscriptionItemId } from '@/settings/billing/utils/groupConnectedAccountOwnersBySubscriptionItemId';

const WORKSPACE_MEMBERS = [
  {
    userWorkspaceId: 'user-workspace-jane',
    name: { firstName: 'Jane', lastName: 'Doe' },
    userEmail: 'jane@example.com',
  },
  {
    userWorkspaceId: 'user-workspace-nameless',
    name: { firstName: '', lastName: '' },
    userEmail: 'nameless@example.com',
  },
];

describe('groupConnectedAccountOwnersBySubscriptionItemId', () => {
  it('groups owners by subscription item and resolves their names', () => {
    const ownersBySubscriptionItemId =
      groupConnectedAccountOwnersBySubscriptionItemId({
        connectedAccountOwners: [
          {
            billingSubscriptionItemId: 'linkedin',
            userWorkspaceId: 'user-workspace-jane',
            connectedAccountCount: 2,
          },
          {
            billingSubscriptionItemId: 'linkedin',
            userWorkspaceId: 'user-workspace-nameless',
            connectedAccountCount: 1,
          },
          {
            billingSubscriptionItemId: 'whatsapp',
            userWorkspaceId: 'user-workspace-removed',
            connectedAccountCount: 1,
          },
        ],
        workspaceMembers: WORKSPACE_MEMBERS,
        unknownMemberName: 'Unknown user',
      });

    expect(ownersBySubscriptionItemId.get('linkedin')).toEqual([
      {
        userWorkspaceId: 'user-workspace-jane',
        name: 'Jane Doe',
        connectedAccountCount: 2,
      },
      {
        userWorkspaceId: 'user-workspace-nameless',
        name: 'nameless@example.com',
        connectedAccountCount: 1,
      },
    ]);
    expect(ownersBySubscriptionItemId.get('whatsapp')).toEqual([
      {
        userWorkspaceId: 'user-workspace-removed',
        name: 'Unknown user',
        connectedAccountCount: 1,
      },
    ]);
  });
});
