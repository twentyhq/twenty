import { type CustomHostnameListResponse } from 'cloudflare/resources/custom-hostnames/custom-hostnames';

import { type UnsubscribeHostnameStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/unsubscribe-hostname-status.type';
import { type EmailingDomainEntity } from 'src/engine/core-modules/emailing-domain/emailing-domain.entity';

export type UnsubscribeHostnameReconciliation = {
  emailingDomain: EmailingDomainEntity;
  customHostname: CustomHostnameListResponse | undefined;
  status: UnsubscribeHostnameStatus;
  shouldRepair: boolean;
};
