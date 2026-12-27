import { type RoleManifest } from 'twenty-shared/application';

import { type PermissionApplication } from '@/applications/types/PermissionApplication';
import { getRoleWithApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleWithApplicationAccess';

// Granting an app means everything it does, including permissions it adds later
export const getRoleWithApplicationToggled = <
  TGrants extends Pick<
    RoleManifest,
    'applicationPermissions' | 'canAccessAllApplications'
  >,
>({
  role,
  application,
  canAccessApplication,
}: {
  role: TGrants;
  application: Pick<PermissionApplication, 'universalIdentifier'>;
  canAccessApplication: boolean;
}): TGrants =>
  getRoleWithApplicationAccess({
    role,
    application,
    access: canAccessApplication
      ? { canAccessApplication: true, canAccessAllPermissionFlags: true }
      : { canAccessApplication: false },
  });
