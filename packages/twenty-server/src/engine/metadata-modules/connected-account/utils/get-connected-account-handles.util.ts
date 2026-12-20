import { isNonEmptyString } from '@sniptt/guards';

import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';

export const getConnectedAccountHandles = ({
  connectedAccount,
}: {
  connectedAccount: Pick<ConnectedAccountEntity, 'handle' | 'handleAliases'>;
}): string[] =>
  [connectedAccount.handle, ...(connectedAccount.handleAliases ?? [])]
    .filter(isNonEmptyString)
    .map((handle) => handle.toLowerCase());
