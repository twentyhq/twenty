/* @license Enterprise */
import { type CustomHostnameListResponse } from 'cloudflare/resources/custom-hostnames/custom-hostnames';
import { isDefined } from 'twenty-shared/utils';

import { CLOUDFLARE_MISSING_CNAME_ERROR } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/constants/cloudflare-missing-cname-error.constant';
import { CLOUDFLARE_NEW_HOSTNAME_GRACE_PERIOD_IN_MS } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/constants/cloudflare-new-hostname-grace-period-in-ms.constant';

export const getCloudflareRedirectionStatus = ({
  created_at: createdAt,
  verification_errors: verificationErrors,
}: Pick<
  CustomHostnameListResponse,
  'created_at' | 'verification_errors'
>): string => {
  if (isDefined(createdAt)) {
    const ageInMs = Date.now() - new Date(createdAt).getTime();

    if (ageInMs < CLOUDFLARE_NEW_HOSTNAME_GRACE_PERIOD_IN_MS) {
      return 'pending';
    }
  }

  if (verificationErrors?.[0] === CLOUDFLARE_MISSING_CNAME_ERROR) {
    return 'error';
  }

  return 'success';
};
