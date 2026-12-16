import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getAdvancedObjectIdsDifferingFromDefault } from '@/settings/roles/role-permissions/object-overrides/utils/getAdvancedObjectIdsDifferingFromDefault';
import { getRoleWithDefaultAdvancedObjectPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithDefaultAdvancedObjectPermissions';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';

export const getNewRoleWithUpdate = ({
  role,
  update,
  advancedObjectMetadataItems,
  canUseRowLevelPermissions,
}: {
  role: RoleWithPartialMembers;
  update: Partial<RoleWithPartialMembers>;
  advancedObjectMetadataItems: EnrichedObjectMetadataItem[];
  canUseRowLevelPermissions: boolean;
}): RoleWithPartialMembers => {
  const customizedObjectIds = getAdvancedObjectIdsDifferingFromDefault({
    role,
    advancedObjectMetadataItems,
    canUseRowLevelPermissions,
  });

  return getRoleWithDefaultAdvancedObjectPermissions({
    role: { ...role, ...update },
    advancedObjectMetadataItems: advancedObjectMetadataItems.filter(
      ({ id }) => !customizedObjectIds.includes(id),
    ),
    canUseRowLevelPermissions,
  });
};
