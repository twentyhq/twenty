/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type PermissionsAccessRequest } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';

export const arePrincipalsRestrictedByRlsRule = ({
  computedRecordPermissions,
  flatObjectMetadata,
}: Pick<
  PermissionsAccessRequest,
  'computedRecordPermissions' | 'flatObjectMetadata'
>): boolean =>
  isDefined(
    computedRecordPermissions.objects[flatObjectMetadata.id]
      ?.rowLevelRecordsPermissions,
  );
