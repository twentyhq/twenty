import { useQuery } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { getWorkspaceMemberNameOrEmail } from 'twenty-shared/workspace';

import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { type BillingApplicationConnectedAccountOwner } from '@/settings/billing/types/BillingApplicationConnectedAccountOwner';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import {
  GetBillingApplicationConnectedAccountOwnersDocument,
  PermissionFlagType,
} from '~/generated-metadata/graphql';

export const useBillingApplicationConnectedAccountOwners = ({
  skip,
}: {
  skip: boolean;
}): Map<string, BillingApplicationConnectedAccountOwner[]> => {
  const { t } = useLingui();
  const currentWorkspaceMembers = useAtomStateValue(
    currentWorkspaceMembersState,
  );
  const hasBillingPermission = useHasPermissionFlag(PermissionFlagType.BILLING);

  // no-cache: this partial selection must not overwrite the subscription cached by the boot query
  const { data } = useQuery(
    GetBillingApplicationConnectedAccountOwnersDocument,
    { skip: skip || !hasBillingPermission, fetchPolicy: 'no-cache' },
  );

  const connectedAccountOwnersBySubscriptionItemId = new Map<
    string,
    BillingApplicationConnectedAccountOwner[]
  >();

  for (const {
    billingSubscriptionItemId,
    userWorkspaceId,
    connectedAccountCount,
  } of data?.currentWorkspace.currentBillingSubscription
    ?.applicationConnectedAccountOwners ?? []) {
    const workspaceMember = currentWorkspaceMembers.find(
      (member) => member.userWorkspaceId === userWorkspaceId,
    );

    connectedAccountOwnersBySubscriptionItemId.set(billingSubscriptionItemId, [
      ...(connectedAccountOwnersBySubscriptionItemId.get(
        billingSubscriptionItemId,
      ) ?? []),
      {
        userWorkspaceId,
        connectedAccountCount,
        name: isDefined(workspaceMember)
          ? getWorkspaceMemberNameOrEmail(workspaceMember)
          : t`Unknown user`,
      },
    ]);
  }

  return connectedAccountOwnersBySubscriptionItemId;
};
