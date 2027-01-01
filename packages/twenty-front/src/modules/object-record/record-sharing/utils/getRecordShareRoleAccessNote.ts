import { t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { type Sharing } from '@/object-record/record-sharing/types/Sharing';
import { RecordSharePrincipalType } from '~/generated-metadata/graphql';

// Owners see what each grant actually gives, not only the level they picked
export const getRecordShareRoleAccessNote = ({
  share: { principalType, principalId, principalRoleId },
  roles,
  objectLabelPlural,
}: {
  share: Pick<
    Sharing<string>['shares'][number],
    'principalType' | 'principalId' | 'principalRoleId'
  >;
  roles: Sharing<string>['roles'];
  objectLabelPlural: string;
}): string | undefined => {
  const roleId =
    principalType === RecordSharePrincipalType.ROLE
      ? principalId
      : principalRoleId;
  const principalRole = roles.find(({ id }) => id === roleId);

  if (
    !isDefined(principalRole) ||
    !isDefined(principalRole.canRead) ||
    principalRole.canRead
  ) {
    return undefined;
  }

  return t`Gets this record only: their role can't access ${objectLabelPlural}`;
};
