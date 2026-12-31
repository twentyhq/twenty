import { isDefined } from 'twenty-shared/utils';
import { type FindOptionsWhere } from 'typeorm';

import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';

// SQL counterpart of isConnectedAccountUsableByCaller; keep the two in sync.
export const buildConnectedAccountUsableByCallerWhere = ({
  baseWhere,
  userWorkspaceId,
}: {
  baseWhere: FindOptionsWhere<ConnectedAccountEntity>;
  userWorkspaceId: string | undefined;
}): FindOptionsWhere<ConnectedAccountEntity>[] => [
  { ...baseWhere, scope: 'WORKSPACE' },
  // An undefined condition would match the accounts of every member
  ...(isDefined(userWorkspaceId) ? [{ ...baseWhere, userWorkspaceId }] : []),
];
