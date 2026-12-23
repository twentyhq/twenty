import { isDefined } from 'twenty-shared/utils';

import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';

export const isConnectedAccountUsableByCaller = ({
  connectedAccount,
  userWorkspaceId,
}: {
  connectedAccount: Pick<ConnectedAccountEntity, 'scope' | 'userWorkspaceId'>;
  userWorkspaceId: string | undefined;
}): boolean =>
  connectedAccount.scope === 'WORKSPACE' ||
  (isDefined(userWorkspaceId) &&
    connectedAccount.userWorkspaceId === userWorkspaceId);
