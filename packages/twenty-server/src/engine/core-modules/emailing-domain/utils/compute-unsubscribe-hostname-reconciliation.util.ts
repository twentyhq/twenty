import { type CustomHostnameListResponse } from 'cloudflare/resources/custom-hostnames/custom-hostnames';
import { isDefined } from 'twenty-shared/utils';

import { UnsubscribeHostnameStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/unsubscribe-hostname-status.type';
import { type UnsubscribeHostnameReconciliation } from 'src/engine/core-modules/emailing-domain/types/unsubscribe-hostname-reconciliation.type';

type CustomHostname = Pick<CustomHostnameListResponse, 'status' | 'ssl'>;

const getHostnameState = (
  status: CustomHostname['status'],
): 'SERVING' | 'VALIDATING' | 'BLOCKED' | 'DELETED' | 'NOT_SERVING' => {
  switch (status) {
    case 'active':
    case 'active_redeploying':
      return 'SERVING';
    case 'pending':
      return 'VALIDATING';
    case 'deleted':
    case 'pending_deletion':
      return 'DELETED';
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

const hasValidationError = (ssl: CustomHostname['ssl'], text: string) =>
  (ssl.validation_errors ?? []).some((validationError) =>
    validationError.message?.toLowerCase().includes(text),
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

  // A deleted hostname can never come back, and it stops the name being registered again.
  if (hostnameState === 'DELETED') {
    return { status: UnsubscribeHostnameStatus.PENDING, repair: 'RECREATE' };
  }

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

  const status = hasValidationError(customHostname.ssl, 'caa')
    ? UnsubscribeHostnameStatus.FAILED
    : UnsubscribeHostnameStatus.PENDING;

  // Cloudflare keeps retrying on its own, and each restart extends the authority's rate limit.
  const isWaitingForCertificateAuthority =
    (hostnameState === 'SERVING' || hostnameState === 'VALIDATING') &&
    certificateState === 'RENEWING' &&
    hasValidationError(customHostname.ssl, 'rate limited');

  return {
    status,
    repair: isWaitingForCertificateAuthority ? 'NONE' : 'RESTART',
  };
};
