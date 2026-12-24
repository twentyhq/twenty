import { SettingsRoleRouteGuard } from '@/settings/roles/components/SettingsRoleRouteGuard';
import { SettingsRoleTwentyPermissionFlagsForm } from '@/settings/roles/role-permissions/permission-flags/components/SettingsRoleTwentyPermissionFlagsForm';
import { Navigate, useParams } from 'react-router-dom';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath, isDefined } from 'twenty-shared/utils';

export const SettingsRoleSettingsPages = () => {
  const { roleId } = useParams();

  if (!isDefined(roleId)) {
    return <Navigate to={getSettingsPath(SettingsPath.Roles)} />;
  }

  return (
    <SettingsRoleRouteGuard roleId={roleId}>
      <SettingsRoleTwentyPermissionFlagsForm
        roleId={roleId}
        permissionType="settings"
      />
    </SettingsRoleRouteGuard>
  );
};
