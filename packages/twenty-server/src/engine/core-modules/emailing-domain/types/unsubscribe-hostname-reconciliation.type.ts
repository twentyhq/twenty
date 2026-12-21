import { type UnsubscribeHostnameStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/unsubscribe-hostname-status.type';

export type UnsubscribeHostnameReconciliation = {
  status: UnsubscribeHostnameStatus;
  action: 'NONE' | 'CREATE' | 'RESTART';
};
