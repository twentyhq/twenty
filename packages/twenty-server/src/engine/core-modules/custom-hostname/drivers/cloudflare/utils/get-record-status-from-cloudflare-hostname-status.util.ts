/* @license Enterprise */
import { type CustomHostnameListResponse } from 'cloudflare/resources/custom-hostnames/custom-hostnames';

import { type CustomHostnameRecordStatus } from 'src/engine/core-modules/custom-hostname/types/custom-hostname-record-status.type';

export const getRecordStatusFromCloudflareHostnameStatus = (
  hostnameStatus: CustomHostnameListResponse['status'],
): CustomHostnameRecordStatus => {
  switch (hostnameStatus) {
    case 'active':
    case 'active_redeploying':
      return 'success';
    case undefined:
    case 'pending':
    case 'pending_migration':
    case 'pending_provisioned':
    case 'provisioned':
    case 'test_pending':
    case 'test_active':
    case 'test_active_apex':
      return 'pending';
    case 'moved':
    case 'blocked':
    case 'pending_blocked':
    case 'deleted':
    case 'pending_deletion':
    case 'test_blocked':
    case 'test_failed':
      return 'error';
    default:
      // Cloudflare can return a status newer than this SDK version: never count it as working.
      hostnameStatus satisfies never;

      return 'pending';
  }
};
