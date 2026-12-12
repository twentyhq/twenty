import { useQuery } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';

import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { type BillingApplicationConnectedAccountOwnerWithName } from '@/settings/billing/types/BillingApplicationConnectedAccountOwnerWithName';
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
}): Map<string, BillingApplicationConnectedAccountOwnerWithName[]> => {
  const { t } = useLingui();
  const currentWorkspaceMembers = useAtomStateValue(
    currentWorkspaceMembersState,
  );
  const hasBillingPermission = useHasPermissionFlag(PermissionFlagType.BILLING);
  const hasWorkspaceMembersPermission = useHasPermissionFlag(
    PermissionFlagType.WORKSPACE_MEMBERS,
  );

  const { data } = useQuery(
    GetBillingApplicationConnectedAccountOwnersDocument,
    { skip: skip || !hasBillingPermission || !hasWorkspaceMembersPermission },
  );

  return groupConnectedAccountOwnersBySubscriptionItemId({
    connectedAccountOwners:
      data?.billingApplicationConnectedAccountOwners ?? [],
    workspaceMembers: currentWorkspaceMembers,
    unknownMemberName: t`Unknown user`,
  });
};
