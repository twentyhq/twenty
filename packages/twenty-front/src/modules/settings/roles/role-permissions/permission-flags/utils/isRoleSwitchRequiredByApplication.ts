import { type RoleManifest } from 'twenty-shared/application';

import { type ApplicationGrantConstraints } from '@/settings/roles/role-permissions/object-overrides/types/ApplicationGrantConstraints';

// A requested permission still pending approval is not granted yet, so it stays free to change
export const isRoleSwitchRequiredByApplication = ({
  applicationGrantConstraints,
  roleSwitch,
}: {
  applicationGrantConstraints: ApplicationGrantConstraints | undefined;
  roleSwitch: keyof Pick<
    RoleManifest,
    'canUpdateAllSettings' | 'canAccessAllTools' | 'canAccessAllApplications'
  >;
}): boolean =>
  (applicationGrantConstraints?.requestedRole[roleSwitch] ?? false) &&
  (applicationGrantConstraints?.grantedRole[roleSwitch] ?? false);
