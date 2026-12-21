import { type CustomHostnameListResponse } from 'cloudflare/resources/custom-hostnames/custom-hostnames';
import { isDefined } from 'twenty-shared/utils';

import { UnsubscribeHostnameStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/unsubscribe-hostname-status.type';
import { type UnsubscribeHostnameReconciliation } from 'src/engine/core-modules/emailing-domain/types/unsubscribe-hostname-reconciliation.type';

type ComputeUnsubscribeHostnameReconciliationInput = {
  customHostname:
    | Pick<CustomHostnameListResponse, 'status' | 'ssl'>
    | undefined;
  previousStatus: UnsubscribeHostnameStatus | null;
  isRegistered: boolean;
  canRepair: boolean;
};

const isBlockedByCertificateAuthority = (
  ssl: CustomHostnameListResponse['ssl'],
): boolean =>
  (ssl.validation_errors ?? []).some((validationError) =>
    validationError.message?.toLowerCase().includes('caa'),
  );

export const computeUnsubscribeHostnameReconciliation = ({
  customHostname,
  previousStatus,
  isRegistered,
  canRepair,
}: ComputeUnsubscribeHostnameReconciliationInput): UnsubscribeHostnameReconciliation => {
  if (!isDefined(customHostname)) {
    return {
      status: UnsubscribeHostnameStatus.PENDING,
      action: !isRegistered || canRepair ? 'CREATE' : 'NONE',
    };
  }

  const repairAction = canRepair ? 'RESTART' : 'NONE';

  switch (customHostname.status) {
    case 'active':
      break;
    case 'blocked':
    case 'pending_blocked':
    case 'test_blocked':
      return { status: UnsubscribeHostnameStatus.FAILED, action: repairAction };
    default:
      return {
        status: UnsubscribeHostnameStatus.PENDING,
        action: repairAction,
      };
  }

  if (isBlockedByCertificateAuthority(customHostname.ssl)) {
    return { status: UnsubscribeHostnameStatus.FAILED, action: repairAction };
  }

  switch (customHostname.ssl.status) {
    case 'active':
      return { status: UnsubscribeHostnameStatus.ACTIVE, action: 'NONE' };
    case 'initializing':
    case 'pending_validation':
    case 'pending_issuance':
    case 'pending_deployment':
      // A renewal passes through these while the previous certificate still serves.
      if (previousStatus === UnsubscribeHostnameStatus.ACTIVE) {
        return { status: UnsubscribeHostnameStatus.ACTIVE, action: 'NONE' };
      }

      return {
        status: UnsubscribeHostnameStatus.PENDING,
        action: repairAction,
      };
    default:
      return {
        status: UnsubscribeHostnameStatus.PENDING,
        action: repairAction,
      };
  }
};
