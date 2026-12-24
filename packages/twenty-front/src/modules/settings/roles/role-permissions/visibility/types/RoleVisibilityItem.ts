import { type RoleVisibilityItemKind } from '@/settings/roles/role-permissions/visibility/types/RoleVisibilityItemKind';
import { type RoleVisibilityRule } from '@/settings/roles/role-permissions/visibility/types/RoleVisibilityRule';

export type RoleVisibilityItem = {
  id: string;
  kind: RoleVisibilityItemKind;
  name: string;
  icon: string | null;
  where: string;
  rule: RoleVisibilityRule;
};
