import {
  type ApplicationAccess,
  type RolePermissionGrants,
} from 'twenty-shared/application';

import { type PermissionApplication } from '@/applications/types/PermissionApplication';
import { getRoleApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleApplicationAccess';

export const getRoleWithApplicationAccess = <
  TRole extends Pick<
    RolePermissionGrants,
    'applicationPermissions' | 'canAccessAllApplications'
  >,
>({
  role,
  application,
  access,
}: {
  role: TRole;
  application: Pick<PermissionApplication, 'universalIdentifier'>;
  access: Partial<ApplicationAccess>;
}): TRole => ({
  ...role,
  applicationPermissions: [
    ...(role.applicationPermissions ?? []).filter(
      ({ applicationUniversalIdentifier }) =>
        applicationUniversalIdentifier !== application.universalIdentifier,
    ),
    {
      applicationUniversalIdentifier: application.universalIdentifier,
      ...getRoleApplicationAccess({ role, application }),
      ...access,
    },
  ],
});
