import { type FindOptionsWhere, In, IsNull } from 'typeorm';

import { MEMBER_EMAIL_ACCOUNT_RULES } from 'src/engine/metadata-modules/connected-account/constants/member-email-account-rules.constant';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';

export const buildMemberEmailAccountWhere = (
  workspaceId: string,
): FindOptionsWhere<ConnectedAccountEntity>[] =>
  MEMBER_EMAIL_ACCOUNT_RULES.map(({ providers, ...criteria }) => ({
    ...criteria,
    workspaceId,
    archivedAt: IsNull(),
    provider: In(providers),
  }));
