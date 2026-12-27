import { type RoleManifest } from 'twenty-shared/application';

import { type PermissionApplication } from '@/applications/types/PermissionApplication';
import { getRoleWithApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleWithApplicationAccess';

// Granting an app means everything it does, including permissions it adds later
export const getRoleWithApplicationToggled = ({
  role,
  application,
  canAccessApplication,
}: {
  role: RoleManifest;
  application: Pick<PermissionApplication, 'universalIdentifier'>;
  canAccessApplication: boolean;
}): RoleManifest =>
  getRoleWithApplicationAccess({
    role,
    application,
    access: canAccessApplication
      ? { canAccessApplication: true, canAccessAllPermissionFlags: true }
      : { canAccessApplication: false },
  });
