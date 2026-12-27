/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type AdditionalConnectedAccount } from 'src/engine/core-modules/billing/types/additional-connected-account.type';

export type ConnectedAccountCount = {
  applicationId: string;
  userWorkspaceId: string;
  connectedAccountCount: number;
};

export const computeConnectedAccountCountsPerMember = ({
  applicationId,
  connectedAccountCounts,
  additionalConnectedAccount,
}: {
  applicationId: string;
  connectedAccountCounts: ConnectedAccountCount[];
  additionalConnectedAccount?: Pick<
    AdditionalConnectedAccount,
    'applicationId' | 'userWorkspaceId'
  >;
}): number[] => {
  const countByUserWorkspaceId = new Map(
    connectedAccountCounts
      .filter((count) => count.applicationId === applicationId)
      .map(({ userWorkspaceId, connectedAccountCount }) => [
        userWorkspaceId,
        connectedAccountCount,
      ]),
  );

  if (
    isDefined(additionalConnectedAccount) &&
    additionalConnectedAccount.applicationId === applicationId
  ) {
    const { userWorkspaceId } = additionalConnectedAccount;

    countByUserWorkspaceId.set(
      userWorkspaceId,
      (countByUserWorkspaceId.get(userWorkspaceId) ?? 0) + 1,
    );
  }

  return [...countByUserWorkspaceId.values()];
};
