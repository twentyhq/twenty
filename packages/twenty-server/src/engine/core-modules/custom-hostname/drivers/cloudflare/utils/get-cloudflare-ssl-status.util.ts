/* @license Enterprise */
import { isNonEmptyString } from '@sniptt/guards';
import { type CustomHostnameListResponse } from 'cloudflare/resources/custom-hostnames/custom-hostnames';

export const getCloudflareSslStatus = (
  ssl: CustomHostnameListResponse['ssl'] | undefined,
): string => {
  if (!isNonEmptyString(ssl?.status) || ssl.status.startsWith('pending')) {
    return 'pending';
  }

  if (ssl.status === 'active') {
    return 'success';
  }

  return ssl.status;
};
