import { isDefined } from 'twenty-shared/utils';

import { type CustomHostname } from 'src/engine/core-modules/custom-hostname/types/custom-hostname.type';
import { UnsubscribeHostnameStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/unsubscribe-hostname-status.type';

export const computeUnsubscribeHostnameStatus = ({
  customHostname,
  previousStatus,
}: {
  customHostname:
    | Pick<CustomHostname, 'recordStatuses' | 'isDeleted' | 'validationProblem'>
    | undefined;
  previousStatus: UnsubscribeHostnameStatus | null;
}): UnsubscribeHostnameStatus => {
  if (!isDefined(customHostname) || customHostname.isDeleted) {
    return UnsubscribeHostnameStatus.PENDING;
  }

  const { redirection, ssl } = customHostname.recordStatuses;

  // The previous certificate keeps serving while its replacement is issued.
  const hasWorkingCertificate =
    ssl === 'success' ||
    (ssl === 'pending' && previousStatus === UnsubscribeHostnameStatus.ACTIVE);

  if (redirection === 'success' && hasWorkingCertificate) {
    return UnsubscribeHostnameStatus.ACTIVE;
  }

  return customHostname.validationProblem === 'refused'
    ? UnsubscribeHostnameStatus.FAILED
    : UnsubscribeHostnameStatus.PENDING;
};
