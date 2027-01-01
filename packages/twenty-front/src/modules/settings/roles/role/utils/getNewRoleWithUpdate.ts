import { type RoleManifest } from 'twenty-shared/application';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getAdvancedObjectsDifferingFromDefault } from '@/settings/roles/role-permissions/object-overrides/utils/getAdvancedObjectsDifferingFromDefault';
import { getRoleWithDefaultAdvancedObjectPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithDefaultAdvancedObjectPermissions';

export const getNewRoleWithUpdate = ({
  role,
  update,
  advancedObjectMetadataItems,
  canUseRowLevelPermissions,
}: {
  role: RoleManifest;
  update: Partial<RoleManifest>;
  advancedObjectMetadataItems: EnrichedObjectMetadataItem[];
  canUseRowLevelPermissions: boolean;
}): RoleManifest => {
  const customizedObjectMetadataItems = getAdvancedObjectsDifferingFromDefault({
    role,
    advancedObjectMetadataItems,
    canUseRowLevelPermissions,
  });

  return getRoleWithDefaultAdvancedObjectPermissions({
    role: { ...role, ...update },
    advancedObjectMetadataItems: advancedObjectMetadataItems.filter(
      (objectMetadataItem) =>
        !customizedObjectMetadataItems.includes(objectMetadataItem),
    ),
    canUseRowLevelPermissions,
  });
};
