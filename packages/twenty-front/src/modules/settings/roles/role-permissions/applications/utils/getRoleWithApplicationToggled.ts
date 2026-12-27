import { type RolePermissionGrants } from 'twenty-shared/application';

import { type PermissionApplication } from '@/applications/types/PermissionApplication';
import { getRoleWithApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleWithApplicationAccess';

// Granting an app means everything it does, including permissions it adds later
export const getRoleWithApplicationToggled = <
  TRole extends Pick<
    RolePermissionGrants,
    'applicationPermissions' | 'canAccessAllApplications'
  >,
>({
  role,
  application,
  canAccessApplication,
}: {
  role: TRole;
  application: Pick<PermissionApplication, 'universalIdentifier'>;
  canAccessApplication: boolean;
}): TRole =>
  getRoleWithApplicationAccess({
    role,
    application,
    access: canAccessApplication
      ? { canAccessApplication: true, canAccessAllPermissionFlags: true }
      : { canAccessApplication: false },
  });
