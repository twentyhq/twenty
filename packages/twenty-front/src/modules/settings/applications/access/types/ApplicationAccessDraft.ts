import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';

export type ApplicationAccessDraft = {
  allObjects?: SettingsRoleObjectPermissionKey[];
  // null marks an object the admin removed
  objects: Record<string, SettingsRoleObjectPermissionKey[] | null>;
};
