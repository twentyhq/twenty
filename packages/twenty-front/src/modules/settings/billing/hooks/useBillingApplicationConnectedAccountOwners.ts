import { useQuery } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { getWorkspaceMemberNameOrEmail } from 'twenty-shared/workspace';

import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { type BillingApplicationConnectedAccountOwner } from '@/settings/billing/types/BillingApplicationConnectedAccountOwner';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { GetBillingApplicationConnectedAccountOwnersDocument } from '~/generated-metadata/graphql';

export const useBillingApplicationConnectedAccountOwners = ({
  skip,
}: {
  skip: boolean;
}): Map<string, BillingApplicationConnectedAccountOwner[]> => {
  const { t } = useLingui();
  const currentWorkspaceMembers = useAtomStateValue(
    currentWorkspaceMembersState,
  );

  // no-cache: this partial selection must not overwrite the subscription items cached by the boot query
  const { data } = useQuery(
    GetBillingApplicationConnectedAccountOwnersDocument,
    { skip, fetchPolicy: 'no-cache' },
  );

  const billingSubscriptionItems =
    data?.currentWorkspace.currentBillingSubscription
      ?.billingSubscriptionItems ?? [];

  return new Map(
    billingSubscriptionItems.flatMap(
      ({ id, applicationConnectedAccountOwners }) =>
        isDefined(applicationConnectedAccountOwners)
          ? [
              [
                id,
                applicationConnectedAccountOwners.map(
                  ({ userWorkspaceId, connectedAccountCount }) => {
                    const workspaceMember = currentWorkspaceMembers.find(
                      (member) => member.userWorkspaceId === userWorkspaceId,
                    );

                    return {
                      userWorkspaceId,
                      connectedAccountCount,
                      name: isDefined(workspaceMember)
                        ? getWorkspaceMemberNameOrEmail(workspaceMember)
                        : t`Unknown user`,
                    };
                  },
                ),
              ],
            ]
          : [],
    ),
  );
};
