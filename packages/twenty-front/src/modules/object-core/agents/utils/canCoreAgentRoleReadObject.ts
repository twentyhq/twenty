import { type RoleManifest } from 'twenty-shared/application';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getObjectDisabledOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectDisabledOperations';
import { getObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperations';
import { getObjectRecordsPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectRecordsPermissions';

export const canCoreAgentRoleReadObject = ({
  role,
  objectMetadataItem,
}: {
  role: Pick<RoleManifest, 'recordsPermissions'>;
  objectMetadataItem: Pick<
    EnrichedObjectMetadataItem,
    'universalIdentifier' | 'disabledObjectPermissionActions'
  >;
}): boolean => {
  const objectUniversalIdentifier = objectMetadataItem.universalIdentifier;

  const canReadAllRecords = getObjectOperations({
    role,
    objectUniversalIdentifier,
    disabledOperations: getObjectDisabledOperations(objectMetadataItem),
  }).includes('canReadAllRecords');

  const canReadSomeRecords =
    getObjectRecordsPermissions({
      role,
      objectUniversalIdentifier,
    })?.rowLevelRecordsPermissions?.some(
      ({ canReadRecords }) => canReadRecords === true,
    ) ?? false;

  return canReadAllRecords || canReadSomeRecords;
};
