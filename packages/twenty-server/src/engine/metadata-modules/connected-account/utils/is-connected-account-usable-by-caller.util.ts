import { isDefined } from 'twenty-shared/utils';

import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';

// A caller bound to no user workspace (API key, application, agent trigger) only gets workspace-shared accounts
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
