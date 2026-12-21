import { isDefined } from 'twenty-shared/utils';

import { MEMBER_EMAIL_ACCOUNT_RULES } from 'src/engine/metadata-modules/connected-account/constants/member-email-account-rules.constant';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';

export const isMemberEmailAccount = ({
  archivedAt,
  provider,
  scope,
}: Pick<ConnectedAccountEntity, 'archivedAt' | 'provider' | 'scope'>) =>
  !isDefined(archivedAt) &&
  MEMBER_EMAIL_ACCOUNT_RULES.some(
    (rule) =>
      rule.providers.includes(provider) &&
      (!isDefined(rule.scope) || scope === rule.scope),
  );
