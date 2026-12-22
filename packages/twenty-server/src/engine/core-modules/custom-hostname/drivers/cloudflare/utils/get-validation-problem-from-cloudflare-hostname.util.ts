/* @license Enterprise */
import { type CustomHostnameListResponse } from 'cloudflare/resources/custom-hostnames/custom-hostnames';

import { getRecordStatusFromCloudflareHostnameStatus } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/utils/get-record-status-from-cloudflare-hostname-status.util';
import { getRecordStatusFromCloudflareSslStatus } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/utils/get-record-status-from-cloudflare-ssl-status.util';
import { type CustomHostnameValidationProblem } from 'src/engine/core-modules/custom-hostname/types/custom-hostname-validation-problem.type';

export const getValidationProblemFromCloudflareHostname = ({
  status,
  ssl,
}: Pick<
  CustomHostnameListResponse,
  'status' | 'ssl'
>): CustomHostnameValidationProblem | null => {
  if (status === 'blocked' || status === 'pending_blocked') {
    return 'refused';
  }

  // Cloudflare reports certificate authority errors as text only, without a code.
  const certificateErrors = (ssl?.validation_errors ?? [])
    .map(({ message }) => message?.toLowerCase() ?? '')
    .join('\n');

  if (certificateErrors.includes('caa')) {
    return 'refused';
  }

  // The error text can outlive the validation it came from.
  const isStillValidating =
    getRecordStatusFromCloudflareHostnameStatus(status) !== 'error' &&
    getRecordStatusFromCloudflareSslStatus(ssl?.status) === 'pending';

  return isStillValidating && certificateErrors.includes('rate limited')
    ? 'rate_limited'
    : null;
};
