/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type PermissionsObjectAccessRequest } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';

export const arePrincipalsRestrictedByRlsRule = ({
  computedRecordPermissions,
  flatObjectMetadata,
}: Pick<
  PermissionsObjectAccessRequest,
  'computedRecordPermissions' | 'flatObjectMetadata'
>): boolean =>
  isDefined(
    computedRecordPermissions.objects[flatObjectMetadata.id]
      ?.rowLevelRecordsPermissions,
  );
