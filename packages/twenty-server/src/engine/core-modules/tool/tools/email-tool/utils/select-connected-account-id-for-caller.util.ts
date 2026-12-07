import { isDefined } from 'twenty-shared/utils';

import { isConnectedAccountUsableByCaller } from 'src/engine/metadata-modules/connected-account/utils/is-connected-account-usable-by-caller.util';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';

export const selectConnectedAccountIdForCaller = ({
  connectedAccounts,
  userWorkspaceId,
}: {
  connectedAccounts: Pick<
    ConnectedAccountEntity,
    'id' | 'scope' | 'userWorkspaceId'
  >[];
  userWorkspaceId?: string;
}): string | undefined => {
  if (!isDefined(userWorkspaceId)) {
    return connectedAccounts[0]?.id;
  }

  const ownAccount = connectedAccounts.find(
    (connectedAccount) => connectedAccount.userWorkspaceId === userWorkspaceId,
  );

  const usableAccount =
    ownAccount ??
    connectedAccounts.find((connectedAccount) =>
      isConnectedAccountUsableByCaller({ connectedAccount, userWorkspaceId }),
    );

  return usableAccount?.id;
};
