import { UnsubscribeHostnameStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/unsubscribe-hostname-status.type';
import { type UnsubscribeHostnameReconciliation } from 'src/engine/core-modules/emailing-domain/types/unsubscribe-hostname-reconciliation.type';

// Repairs without published DNS would re-create abandoned hostnames forever;
// a failed hostname needs the customer, so it is retried once a day only.
export const getUnsubscribeHostnameRepairCondition = ({
  reconciliation,
  isRegistered,
  isUserTriggered,
  isDailyRetryHour,
}: {
  reconciliation: UnsubscribeHostnameReconciliation;
  isRegistered: boolean;
  isUserTriggered: boolean;
  isDailyRetryHour: boolean;
}): 'REPAIR' | 'SKIP' | 'REPAIR_IF_DNS_PUBLISHED' => {
  if (reconciliation.repair === 'NONE') {
    return 'SKIP';
  }

  if (isUserTriggered) {
    return 'REPAIR';
  }

  if (reconciliation.repair === 'CREATE' && !isRegistered) {
    return 'REPAIR';
  }

  if (
    reconciliation.status === UnsubscribeHostnameStatus.FAILED &&
    !isDailyRetryHour
  ) {
    return 'SKIP';
  }

  return 'REPAIR_IF_DNS_PUBLISHED';
};
