/* @license Enterprise */
import { type CustomHostnameListResponse } from 'cloudflare/resources/custom-hostnames/custom-hostnames';

import { type CustomHostnameRecordStatus } from 'src/engine/core-modules/custom-hostname/types/custom-hostname-record-status.type';

export const getRecordStatusFromCloudflareSslStatus = (
  sslStatus: CustomHostnameListResponse['ssl']['status'],
): CustomHostnameRecordStatus => {
  switch (sslStatus) {
    case 'active':
      return 'success';
    case undefined:
    case 'initializing':
    case 'pending_validation':
    case 'pending_issuance':
    case 'pending_deployment':
    case 'pending_expiration':
    case 'pending_cleanup':
    case 'holding_deployment':
    case 'backup_issued':
    case 'staging_deployment':
    case 'staging_active':
      return 'pending';
    case 'initializing_timed_out':
    case 'validation_timed_out':
    case 'issuance_timed_out':
    case 'deployment_timed_out':
    case 'deletion_timed_out':
    case 'expired':
    case 'deactivating':
    case 'inactive':
    case 'pending_deletion':
    case 'deleted':
      return 'error';
    default:
      // Cloudflare can return a status newer than this SDK version: never count it as working.
      sslStatus satisfies never;

      return 'pending';
  }
};
