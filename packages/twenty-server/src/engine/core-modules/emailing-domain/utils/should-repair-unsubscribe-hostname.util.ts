import { isDefined } from 'twenty-shared/utils';

import { type CustomHostname } from 'src/engine/core-modules/custom-hostname/types/custom-hostname.type';
import { UnsubscribeHostnameStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/unsubscribe-hostname-status.type';

export const shouldRepairUnsubscribeHostname = async ({
  status,
  customHostname,
  isUserTriggered,
  isDailyRetryHour,
  areCnameRecordsPublished,
}: {
  status: UnsubscribeHostnameStatus;
  customHostname: Pick<CustomHostname, 'validationProblem'> | undefined;
  isUserTriggered: boolean;
  isDailyRetryHour: boolean;
  areCnameRecordsPublished: () => Promise<boolean>;
}): Promise<boolean> => {
  if (status === UnsubscribeHostnameStatus.ACTIVE) {
    return false;
  }

  // Restarting would extend the certificate authority's rate limit.
  if (customHostname?.validationProblem === 'rate_limited') {
    return false;
  }

  if (isUserTriggered || !isDefined(customHostname)) {
    return true;
  }

  // FAILED needs a change from the customer, so once a day is enough.
  if (status === UnsubscribeHostnameStatus.FAILED && !isDailyRetryHour) {
    return false;
  }

  return areCnameRecordsPublished();
};
