import { type CustomHostnameListResponse } from 'cloudflare/resources/custom-hostnames/custom-hostnames';

export const getCustomHostnameCertificateState = (
  status: CustomHostnameListResponse['ssl']['status'],
): 'SERVING' | 'RENEWING' | 'NOT_SERVING' => {
  switch (status) {
    case 'active':
    case 'pending_expiration':
      return 'SERVING';
    case 'initializing':
    case 'pending_validation':
    case 'pending_issuance':
    case 'pending_deployment':
    case 'staging_deployment':
    case 'staging_active':
    case 'holding_deployment':
    case 'backup_issued':
      return 'RENEWING';
    default:
      return 'NOT_SERVING';
  }
};
