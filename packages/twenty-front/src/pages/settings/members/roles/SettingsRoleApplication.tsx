import { SettingsRoleRouteGuard } from '@/settings/roles/components/SettingsRoleRouteGuard';
import { SettingsRoleApplicationForm } from '@/settings/roles/role-permissions/applications/components/SettingsRoleApplicationForm';
import { Navigate, useParams } from 'react-router-dom';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath, isDefined } from 'twenty-shared/utils';

export const SettingsRoleApplication = () => {
  const { roleId, applicationId } = useParams();

  if (!isDefined(roleId)) {
    return <Navigate to={getSettingsPath(SettingsPath.Roles)} />;
  }

  if (!isDefined(applicationId)) {
    return (
      <Navigate to={getSettingsPath(SettingsPath.RoleDetail, { roleId })} />
    );
  }

  return (
    <SettingsRoleRouteGuard roleId={roleId}>
      <SettingsRoleApplicationForm
        roleId={roleId}
        applicationId={applicationId}
      />
    </SettingsRoleRouteGuard>
  );
};
