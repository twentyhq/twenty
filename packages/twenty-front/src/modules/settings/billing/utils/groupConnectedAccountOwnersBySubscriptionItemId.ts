import { isDefined } from 'twenty-shared/utils';
import { getWorkspaceMemberNameOrEmail } from 'twenty-shared/workspace';

import { type BillingApplicationConnectedAccountOwnerWithName } from '@/settings/billing/types/BillingApplicationConnectedAccountOwnerWithName';
import { type BillingApplicationConnectedAccountOwner } from '~/generated-metadata/graphql';
import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';

export const groupConnectedAccountOwnersBySubscriptionItemId = ({
  connectedAccountOwners,
  workspaceMembers,
  unknownMemberName,
}: {
  connectedAccountOwners: Pick<
    BillingApplicationConnectedAccountOwner,
    'billingSubscriptionItemId' | 'userWorkspaceId' | 'connectedAccountCount'
  >[];
  workspaceMembers: Pick<
    PartialWorkspaceMember,
    'userWorkspaceId' | 'name' | 'userEmail'
  >[];
  unknownMemberName: string;
}): Map<string, BillingApplicationConnectedAccountOwnerWithName[]> => {
  const ownersBySubscriptionItemId = new Map<
    string,
    BillingApplicationConnectedAccountOwnerWithName[]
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
