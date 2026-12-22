import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';

export type ConnectedAccountHandles = Pick<
  ConnectedAccountEntity,
  'provider' | 'scope' | 'userWorkspaceId' | 'handle' | 'handleAliases'
>;
