import { type RoleManifest } from 'twenty-shared/application';

export const shouldShowAllAccessSwitch = ({
  role,
  hasAllAccess,
}: {
  role: Pick<RoleManifest, 'canBeAssignedToAgents' | 'canBeAssignedToUsers'>;
  hasAllAccess: boolean;
}): boolean =>
  hasAllAccess ||
  !role.canBeAssignedToAgents ||
  (role.canBeAssignedToUsers ?? false);
