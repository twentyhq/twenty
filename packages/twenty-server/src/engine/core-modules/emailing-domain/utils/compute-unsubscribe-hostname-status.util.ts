import { type CustomHostnameListResponse } from 'cloudflare/resources/custom-hostnames/custom-hostnames';
import { isDefined } from 'twenty-shared/utils';

import { isDeletedCustomHostname } from 'src/engine/core-modules/dns-manager/utils/is-deleted-custom-hostname.util';
import { UnsubscribeHostnameStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/unsubscribe-hostname-status.type';
import { getCustomHostnameCertificateState } from 'src/engine/core-modules/emailing-domain/utils/get-custom-hostname-certificate-state.util';
import { hasCustomHostnameValidationError } from 'src/engine/core-modules/emailing-domain/utils/has-custom-hostname-validation-error.util';

const getHostnameState = (
  status: CustomHostnameListResponse['status'],
): 'SERVING' | 'BLOCKED' | 'NOT_SERVING' => {
  switch (status) {
    case 'active':
    case 'active_redeploying':
      return 'SERVING';
    case 'blocked':
    case 'pending_blocked':
    case 'test_blocked':
      return 'BLOCKED';
    default:
      return 'NOT_SERVING';
  }
};

export const computeUnsubscribeHostnameStatus = ({
  customHostname,
  previousStatus,
}: {
  customHostname:
    | Pick<CustomHostnameListResponse, 'status' | 'ssl'>
    | undefined;
  previousStatus: UnsubscribeHostnameStatus | null;
}): UnsubscribeHostnameStatus => {
  if (!isDefined(customHostname) || isDeletedCustomHostname(customHostname)) {
    return UnsubscribeHostnameStatus.PENDING;
  }

  const hostnameState = getHostnameState(customHostname.status);

  if (hostnameState === 'BLOCKED') {
    return UnsubscribeHostnameStatus.FAILED;
  }

  const certificateState = getCustomHostnameCertificateState(
    customHostname.ssl.status,
  );

  if (hostnameState === 'SERVING' && certificateState === 'SERVING') {
    return UnsubscribeHostnameStatus.ACTIVE;
  }

  // The previous certificate keeps serving while its replacement is issued.
  if (
    hostnameState === 'SERVING' &&
    certificateState === 'RENEWING' &&
    previousStatus === UnsubscribeHostnameStatus.ACTIVE
  ) {
    return UnsubscribeHostnameStatus.ACTIVE;
  }

  if (
    hasCustomHostnameValidationError({ ssl: customHostname.ssl, text: 'caa' })
  ) {
    return UnsubscribeHostnameStatus.FAILED;
  }

  return UnsubscribeHostnameStatus.PENDING;
};
