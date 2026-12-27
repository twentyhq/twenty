import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';

export type WorkflowAiAgentObjectPermissionChange = {
  // null for all objects
  objectMetadataId: string | null;
  operation: SettingsRoleObjectPermissionKey;
};
