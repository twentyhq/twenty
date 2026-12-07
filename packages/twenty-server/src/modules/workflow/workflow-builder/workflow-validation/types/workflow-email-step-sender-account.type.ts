import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';

export type WorkflowEmailStepSenderAccount = Pick<
  ConnectedAccountEntity,
  | 'id'
  | 'handle'
  | 'provider'
  | 'scopes'
  | 'connectionParameters'
  | 'archivedAt'
>;
