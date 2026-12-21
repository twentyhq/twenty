import { type UnsubscribeHostnameStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/unsubscribe-hostname-status.type';
import { type UnsubscribeHostnameRepair } from 'src/engine/core-modules/emailing-domain/types/unsubscribe-hostname-repair.type';

export type UnsubscribeHostnameReconciliation = {
  status: UnsubscribeHostnameStatus;
  repair: UnsubscribeHostnameRepair;
};
