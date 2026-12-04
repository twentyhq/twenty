import { isDefined } from 'twenty-shared/utils';
import { getWorkspaceMemberNameOrEmail } from 'twenty-shared/workspace';

import { type BillingApplicationConnectedAccountOwner } from '@/settings/billing/types/BillingApplicationConnectedAccountOwner';
import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';

export const groupConnectedAccountOwnersBySubscriptionItemId = ({
  connectedAccountOwners,
  workspaceMembers,
  unknownMemberName,
}: {
  connectedAccountOwners: {
    billingSubscriptionItemId: string;
    userWorkspaceId: string;
    connectedAccountCount: number;
  }[];
  workspaceMembers: Pick<
    PartialWorkspaceMember,
    'userWorkspaceId' | 'name' | 'userEmail'
  >[];
  unknownMemberName: string;
}): Map<string, BillingApplicationConnectedAccountOwner[]> => {
  const ownersBySubscriptionItemId = new Map<
    string,
    BillingApplicationConnectedAccountOwner[]
  >();

  for (const {
    billingSubscriptionItemId,
    userWorkspaceId,
    connectedAccountCount,
  } of connectedAccountOwners) {
    const workspaceMember = workspaceMembers.find(
      (member) => member.userWorkspaceId === userWorkspaceId,
    );

    ownersBySubscriptionItemId.set(billingSubscriptionItemId, [
      ...(ownersBySubscriptionItemId.get(billingSubscriptionItemId) ?? []),
      {
        userWorkspaceId,
        connectedAccountCount,
        name: isDefined(workspaceMember)
          ? getWorkspaceMemberNameOrEmail(workspaceMember)
          : unknownMemberName,
      },
    ]);
  }

  return ownersBySubscriptionItemId;
};
