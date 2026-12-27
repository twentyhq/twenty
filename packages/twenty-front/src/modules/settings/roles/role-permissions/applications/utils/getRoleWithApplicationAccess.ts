import {
  type ApplicationAccess,
  type RoleManifest,
} from 'twenty-shared/application';

import { type PermissionApplication } from '@/applications/types/PermissionApplication';
import { getRoleApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleApplicationAccess';

export const getRoleWithApplicationAccess = ({
  role,
  application,
  access,
}: {
  role: RoleManifest;
  application: Pick<PermissionApplication, 'universalIdentifier'>;
  access: Partial<ApplicationAccess>;
}): RoleManifest => ({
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
