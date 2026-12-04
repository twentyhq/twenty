import { useQuery } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';

import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { type BillingApplicationConnectedAccountOwner } from '@/settings/billing/types/BillingApplicationConnectedAccountOwner';
import { groupConnectedAccountOwnersBySubscriptionItemId } from '@/settings/billing/utils/groupConnectedAccountOwnersBySubscriptionItemId';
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
  const hasWorkspaceMembersPermission = useHasPermissionFlag(
    PermissionFlagType.WORKSPACE_MEMBERS,
  );

  // no-cache: this partial selection must not overwrite the subscription cached by the boot query
  const { data } = useQuery(
    GetBillingApplicationConnectedAccountOwnersDocument,
    {
      skip: skip || !hasBillingPermission || !hasWorkspaceMembersPermission,
      fetchPolicy: 'no-cache',
    },
  );

  return groupConnectedAccountOwnersBySubscriptionItemId({
    connectedAccountOwners:
      data?.currentWorkspace.currentBillingSubscription
        ?.applicationConnectedAccountOwners ?? [],
    workspaceMembers: currentWorkspaceMembers,
    unknownMemberName: t`Unknown user`,
  });
};
