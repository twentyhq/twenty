/* @license Enterprise */

import { type PermissionsAccessRequest } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { isPrivateRecordsEnabled } from 'src/engine/permissions/internal/private-record/utils/is-private-records-enabled.util';
import { temporaryExcludePermissionStorageObject } from 'src/engine/permissions/utils/temporary-exclude-permission-storage-object.util';

export const arePrivateRecordsApplicable = ({
  flatObjectMetadata,
  operationType,
  metadataMaps: { featureFlagsMap },
}: Pick<PermissionsAccessRequest, 'flatObjectMetadata' | 'operationType'> & {
  metadataMaps: Pick<
    PermissionsAccessRequest['metadataMaps'],
    'featureFlagsMap'
  >;
}): boolean =>
  operationType !== 'create' &&
  !temporaryExcludePermissionStorageObject(flatObjectMetadata) &&
  isPrivateRecordsEnabled({ featureFlagsMap });
