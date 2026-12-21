import { type CustomHostnameListResponse } from 'cloudflare/resources/custom-hostnames/custom-hostnames';
import { isDefined } from 'twenty-shared/utils';

import { UnsubscribeHostnameStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/unsubscribe-hostname-status.type';
import { type UnsubscribeHostnameReconciliation } from 'src/engine/core-modules/emailing-domain/types/unsubscribe-hostname-reconciliation.type';

type CustomHostname = Pick<CustomHostnameListResponse, 'status' | 'ssl'>;

const getHostnameState = (
  status: CustomHostname['status'],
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

const getCertificateState = (
  status: CustomHostname['ssl']['status'],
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

const isBlockedByCertificateAuthority = (ssl: CustomHostname['ssl']) =>
  (ssl.validation_errors ?? []).some((validationError) =>
    validationError.message?.toLowerCase().includes('caa'),
  );

export const computeUnsubscribeHostnameReconciliation = ({
  customHostname,
  previousStatus,
}: {
  customHostname: CustomHostname | undefined;
  previousStatus: UnsubscribeHostnameStatus | null;
}): UnsubscribeHostnameReconciliation => {
  if (!isDefined(customHostname)) {
    return { status: UnsubscribeHostnameStatus.PENDING, repair: 'CREATE' };
  }

  const hostnameState = getHostnameState(customHostname.status);

  if (hostnameState === 'BLOCKED') {
    return { status: UnsubscribeHostnameStatus.FAILED, repair: 'RESTART' };
  }

  const certificateState = getCertificateState(customHostname.ssl.status);

  if (hostnameState === 'SERVING' && certificateState === 'SERVING') {
    return { status: UnsubscribeHostnameStatus.ACTIVE, repair: 'NONE' };
  }

  // The previous certificate keeps serving while its replacement is issued.
  if (
    hostnameState === 'SERVING' &&
    certificateState === 'RENEWING' &&
    previousStatus === UnsubscribeHostnameStatus.ACTIVE
  ) {
    return { status: UnsubscribeHostnameStatus.ACTIVE, repair: 'NONE' };
  }

  if (isBlockedByCertificateAuthority(customHostname.ssl)) {
    return { status: UnsubscribeHostnameStatus.FAILED, repair: 'RESTART' };
  }

  return { status: UnsubscribeHostnameStatus.PENDING, repair: 'RESTART' };
};
