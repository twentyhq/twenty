import { type CustomHostnameListResponse } from 'cloudflare/resources/custom-hostnames/custom-hostnames';
import { isDefined } from 'twenty-shared/utils';

import { UnsubscribeHostnameStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/unsubscribe-hostname-status.type';
import { getCustomHostnameCertificateState } from 'src/engine/core-modules/emailing-domain/utils/get-custom-hostname-certificate-state.util';
import { hasCustomHostnameValidationError } from 'src/engine/core-modules/emailing-domain/utils/has-custom-hostname-validation-error.util';

type CustomHostname = Pick<CustomHostnameListResponse, 'status' | 'ssl'>;

const isStillValidatedByCloudflare = (status: CustomHostname['status']) => {
  switch (status) {
    case 'pending':
    case 'active':
    case 'active_redeploying':
      return true;
    default:
      return false;
  }
};

// Cloudflare keeps retrying on its own, and each restart extends the authority's rate limit.
const isWaitingForCertificateAuthority = (customHostname: CustomHostname) =>
  isStillValidatedByCloudflare(customHostname.status) &&
  getCustomHostnameCertificateState(customHostname.ssl.status) === 'RENEWING' &&
  hasCustomHostnameValidationError({
    ssl: customHostname.ssl,
    text: 'rate limited',
  });

// Without the DNS check abandoned setups loop; FAILED needs the customer, so it retries daily.
export const shouldRepairUnsubscribeHostname = async ({
  status,
  customHostname,
  isRegistered,
  isUserTriggered,
  isDailyRetryHour,
  areCnameRecordsPublished,
}: {
  status: UnsubscribeHostnameStatus;
  customHostname: CustomHostname | undefined;
  isRegistered: boolean;
  isUserTriggered: boolean;
  isDailyRetryHour: boolean;
  areCnameRecordsPublished: () => Promise<boolean>;
}): Promise<boolean> => {
  if (status === UnsubscribeHostnameStatus.ACTIVE) {
    return false;
  }

  if (
    isDefined(customHostname) &&
    isWaitingForCertificateAuthority(customHostname)
  ) {
    return false;
  }

  if (isUserTriggered || (!isRegistered && !isDefined(customHostname))) {
    return true;
  }

  if (status === UnsubscribeHostnameStatus.FAILED && !isDailyRetryHour) {
    return false;
  }

  return areCnameRecordsPublished();
};
