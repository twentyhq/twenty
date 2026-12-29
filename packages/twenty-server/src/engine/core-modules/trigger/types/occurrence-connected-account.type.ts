import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';

export type OccurrenceConnectedAccount = Pick<
  ConnectedAccountEntity,
  'id' | 'scope' | 'userWorkspaceId' | 'archivedAt'
>;
