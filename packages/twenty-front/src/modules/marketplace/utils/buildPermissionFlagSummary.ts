import { plural } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { IconLock } from 'twenty-ui/icon';

import { type PermissionSummaryItem } from '@/marketplace/types/PermissionSummaryItem';
import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';

export const buildPermissionFlagSummary = ({
  requestedUniversalIdentifiers,
  permissionFlags,
}: {
  requestedUniversalIdentifiers: string[];
  permissionFlags: Pick<
    SettingsRolePermissionsSettingPermission,
    'universalIdentifier' | 'label' | 'description' | 'Icon'
  >[];
}): PermissionSummaryItem[] => {
  const requested = new Set(requestedUniversalIdentifiers);
  const knownPermissionFlags = permissionFlags.filter(
    ({ universalIdentifier }) => requested.has(universalIdentifier),
  );
  const unknownCount = requested.size - knownPermissionFlags.length;

  return [
    ...knownPermissionFlags.map(({ Icon, label, description }) => ({
      Icon,
      label: isNonEmptyString(description) ? description : label,
    })),
    // Admins consent from this list, so a permission without a name still counts
    ...(unknownCount > 0
      ? [
          {
            Icon: IconLock,
            label: plural(unknownCount, {
              one: 'Get # other permission',
              other: 'Get # other permissions',
            }),
          },
        ]
      : []),
  ];
};
