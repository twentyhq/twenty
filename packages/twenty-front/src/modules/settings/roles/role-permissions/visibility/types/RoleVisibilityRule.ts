import { type RoleVisibilityOtherTest } from '@/settings/roles/role-permissions/visibility/types/RoleVisibilityOtherTest';

export type RoleVisibilityRule =
  | { type: 'shownOnlyToRole' }
  | {
      type: 'shownToRoleAndOtherRoles';
      otherRoleUniversalIdentifiers: string[];
    }
  | { type: 'hiddenFromRole' }
  | {
      type: 'dependsOnRoleAndOtherTests';
      otherTests: RoleVisibilityOtherTest[];
    };
