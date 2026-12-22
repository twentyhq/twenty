/* @license Enterprise */
import { type CustomHostnameListResponse } from 'cloudflare/resources/custom-hostnames/custom-hostnames';

import { getCloudflareCertificateCnameRecord } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/utils/get-cloudflare-certificate-cname-record.util';
import { getRecordStatusFromCloudflareHostnameStatus } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/utils/get-record-status-from-cloudflare-hostname-status.util';
import { getRecordStatusFromCloudflareSslStatus } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/utils/get-record-status-from-cloudflare-ssl-status.util';
import { getValidationProblemFromCloudflareHostname } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/utils/get-validation-problem-from-cloudflare-hostname.util';
import { type CustomHostname } from 'src/engine/core-modules/custom-hostname/types/custom-hostname.type';

export const getCustomHostnameFromCloudflareHostname = ({
  cloudflareHostname: { id, hostname, status, ssl },
  dcvDelegationId,
}: {
  cloudflareHostname: Pick<
    CustomHostnameListResponse,
    'id' | 'hostname' | 'status' | 'ssl'
  >;
  dcvDelegationId: string;
}): CustomHostname => ({
  id,
  hostname,
  certificateCnameRecord: getCloudflareCertificateCnameRecord({
    hostname,
    ssl,
    dcvDelegationId,
  }),
  recordStatuses: {
    redirection: getRecordStatusFromCloudflareHostnameStatus(status),
    ssl: getRecordStatusFromCloudflareSslStatus(ssl?.status),
  },
  isDeleted: status === 'deleted' || status === 'pending_deletion',
  validationProblem: getValidationProblemFromCloudflareHostname({
    status,
    ssl,
  }),
});
