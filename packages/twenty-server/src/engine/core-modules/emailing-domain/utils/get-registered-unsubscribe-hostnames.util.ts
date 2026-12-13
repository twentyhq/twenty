import { isNonEmptyString } from '@sniptt/guards';

import { type EmailingDomainEntity } from 'src/engine/core-modules/emailing-domain/emailing-domain.entity';

// Without an id the hostname is the server's own, not one registered with the DNS provider.
export const getRegisteredUnsubscribeHostnames = (
  emailingDomains: Pick<
    EmailingDomainEntity,
    'unsubscribeHostname' | 'unsubscribeHostnameId'
  >[],
): string[] =>
  emailingDomains.flatMap(({ unsubscribeHostname, unsubscribeHostnameId }) =>
    isNonEmptyString(unsubscribeHostname) &&
    isNonEmptyString(unsubscribeHostnameId)
      ? [unsubscribeHostname]
      : [],
  );
