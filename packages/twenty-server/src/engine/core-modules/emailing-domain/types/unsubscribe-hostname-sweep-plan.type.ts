import { type CustomHostnameListResponse } from 'cloudflare/resources/custom-hostnames/custom-hostnames';

import { type EmailingDomainEntity } from 'src/engine/core-modules/emailing-domain/emailing-domain.entity';
import { type UnsubscribeHostnameReconciliation } from 'src/engine/core-modules/emailing-domain/types/unsubscribe-hostname-reconciliation.type';

export type UnsubscribeHostnameSweepPlan = {
  id: string;
  emailingDomain: EmailingDomainEntity;
  customHostname: CustomHostnameListResponse | undefined;
  reconciliation: UnsubscribeHostnameReconciliation;
};
