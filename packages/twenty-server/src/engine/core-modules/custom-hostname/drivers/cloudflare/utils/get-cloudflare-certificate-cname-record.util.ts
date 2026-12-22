/* @license Enterprise */
import { type CustomHostnameListResponse } from 'cloudflare/resources/custom-hostnames/custom-hostnames';

import { cloudflareSslDcvDelegationSchema } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/schemas/cloudflare-ssl-dcv-delegation.schema';
import { type CustomHostname } from 'src/engine/core-modules/custom-hostname/types/custom-hostname.type';

export const getCloudflareCertificateCnameRecord = ({
  hostname,
  ssl,
  dcvDelegationId,
}: Pick<CustomHostnameListResponse, 'hostname' | 'ssl'> & {
  dcvDelegationId: string;
}): CustomHostname['certificateCnameRecord'] => {
  const parsedSsl = cloudflareSslDcvDelegationSchema.safeParse(ssl);
  const delegationRecord = parsedSsl.data?.dcv_delegation_records?.[0];

  return {
    key: delegationRecord?.cname ?? `_acme-challenge.${hostname}`,
    value:
      delegationRecord?.cname_target ??
      `${hostname}.${dcvDelegationId}.dcv.cloudflare.com`,
  };
};
