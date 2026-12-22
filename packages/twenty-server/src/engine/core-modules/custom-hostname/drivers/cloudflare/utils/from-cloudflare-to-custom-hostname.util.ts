/* @license Enterprise */
import { type CustomHostnameListResponse } from 'cloudflare/resources/custom-hostnames/custom-hostnames';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { type CustomHostname } from 'src/engine/core-modules/custom-hostname/types/custom-hostname.type';

const NEW_HOSTNAME_GRACE_PERIOD_IN_MS = 10_000;

const sslDcvDelegationSchema = z.object({
  dcv_delegation_records: z
    .array(
      z.object({
        cname: z.string().optional(),
        cname_target: z.string().optional(),
      }),
    )
    .optional(),
});

const getRedirectionStatus = ({
  created_at,
  verification_errors,
}: Pick<
  CustomHostnameListResponse,
  'created_at' | 'verification_errors'
>): string => {
  if (
    isDefined(created_at) &&
    Date.now() - new Date(created_at).getTime() <
      NEW_HOSTNAME_GRACE_PERIOD_IN_MS
  ) {
    return 'pending';
  }

  return verification_errors?.[0] ===
    'custom hostname does not CNAME to this zone.'
    ? 'error'
    : 'success';
};

const getSslStatus = ({
  ssl,
}: Pick<CustomHostnameListResponse, 'ssl'>): string => {
  if (!isNonEmptyString(ssl?.status) || ssl.status.startsWith('pending')) {
    return 'pending';
  }

  return ssl.status === 'active' ? 'success' : ssl.status;
};

export const fromCloudflareToCustomHostname = ({
  cloudflareCustomHostname,
  dcvDelegationId,
}: {
  cloudflareCustomHostname: Pick<
    CustomHostnameListResponse,
    'id' | 'hostname' | 'ssl' | 'created_at' | 'verification_errors'
  >;
  dcvDelegationId: string;
}): CustomHostname => {
  const { id, hostname, ssl } = cloudflareCustomHostname;

  const dcvRecord =
    sslDcvDelegationSchema.safeParse(ssl).data?.dcv_delegation_records?.[0];

  return {
    id,
    hostname,
    certificateCnameRecord: {
      key: dcvRecord?.cname ?? `_acme-challenge.${hostname}`,
      value:
        dcvRecord?.cname_target ??
        `${hostname}.${dcvDelegationId}.dcv.cloudflare.com`,
    },
    recordStatuses: {
      redirection: getRedirectionStatus(cloudflareCustomHostname),
      ssl: getSslStatus(cloudflareCustomHostname),
    },
  };
};
