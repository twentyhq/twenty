/* @license Enterprise */

import { EVERYONE_PRINCIPAL_ID } from 'twenty-shared/constants';
import { RecordSharePrincipalType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type RecordShareInput } from 'src/engine/permissions/internal/record-share/types/record-share-input.type';

export const findSingleRecordSharePrincipal = ({
  workspaceMemberId,
  roleId,
  everyone,
}: {
  workspaceMemberId?: string | null;
  roleId?: string | null;
  everyone?: boolean | null;
}): Pick<RecordShareInput, 'principalId' | 'principalType'> | undefined => {
  const principals = [
    {
      principalId: workspaceMemberId,
      principalType: RecordSharePrincipalType.WORKSPACE_MEMBER,
    },
    { principalId: roleId, principalType: RecordSharePrincipalType.ROLE },
    {
      principalId: everyone ? EVERYONE_PRINCIPAL_ID : undefined,
      principalType: RecordSharePrincipalType.EVERYONE,
    },
  ].flatMap(({ principalId, principalType }) =>
    isDefined(principalId) ? [{ principalId, principalType }] : [],
  );

  return principals.length === 1 ? principals[0] : undefined;
};
