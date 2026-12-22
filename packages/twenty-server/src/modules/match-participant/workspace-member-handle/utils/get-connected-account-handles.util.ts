import { isNonEmptyString } from '@sniptt/guards';

import { type ConnectedAccountHandles } from 'src/modules/match-participant/workspace-member-handle/types/connected-account-handles.type';

export const getConnectedAccountHandles = ({
  handle,
  handleAliases,
}: Pick<ConnectedAccountHandles, 'handle' | 'handleAliases'>): string[] => [
  ...new Set(
    [handle, ...(handleAliases ?? [])]
      .filter(isNonEmptyString)
      .map((accountHandle) => accountHandle.toLowerCase()),
  ),
];
