import { type CustomHostname } from 'src/engine/core-modules/custom-hostname/types/custom-hostname.type';
import { type UnsubscribeHostnameStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/unsubscribe-hostname-status.type';
import { type EmailingDomainEntity } from 'src/engine/core-modules/emailing-domain/emailing-domain.entity';

export type UnsubscribeHostnameReconciliation = {
  emailingDomain: EmailingDomainEntity;
  customHostname: CustomHostname | undefined;
  status: UnsubscribeHostnameStatus;
  shouldRepair: boolean;
};
