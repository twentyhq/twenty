import { type ApplicationAccessOperations } from '@/settings/applications/access/types/ApplicationAccessOperations';
import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { SETTINGS_ROLE_OBJECT_PERMISSION_KEYS } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionKeys';
import { getObjectOperationsWithReadDependency } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperationsWithReadDependency';

export const getNextApplicationAccessOperations = ({
  access: { granted, required },
  nextOperations,
  disabledOperations = [],
}: {
  access: ApplicationAccessOperations;
  nextOperations: SettingsRoleObjectPermissionKey[];
  disabledOperations?: SettingsRoleObjectPermissionKey[];
}): SettingsRoleObjectPermissionKey[] => {
  const nextWithReadDependency = getObjectOperationsWithReadDependency({
    previousOperations: granted,
    nextOperations,
    disabledOperations,
  });

  return SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.filter(
    (operation) =>
      (required.includes(operation) && granted.includes(operation)) ||
      nextWithReadDependency.includes(operation),
  );
};
