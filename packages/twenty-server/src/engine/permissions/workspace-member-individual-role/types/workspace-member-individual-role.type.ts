import {
  type ObjectRecordsPermissionsManifest,
  type RoleManifest,
} from 'twenty-shared/application';

export type WorkspaceMemberIndividualRolePrincipal =
  | { type: 'userWorkspace'; userWorkspaceId: string }
  // TODO(@charlesBochet): remove the API key channel visibility exemption after 2026-11-30
  | { type: 'apiKeys' };

export type UnreadableNestedFieldDeclaration = {
  objectUniversalIdentifier: string;
  fieldUniversalIdentifier: string;
  sourceFieldUniversalIdentifier: string;
};

export type WorkspaceMemberIndividualRole = {
  principal: WorkspaceMemberIndividualRolePrincipal;
  recordsPermissions: RoleManifest['recordsPermissions'];
  unreadableNestedFields?: UnreadableNestedFieldDeclaration[];
};

export type WorkspaceMemberIndividualRoleRules = {
  buildObjectsRecordsPermissions: (
    principal: WorkspaceMemberIndividualRolePrincipal,
  ) => ObjectRecordsPermissionsManifest[];
  unreadableNestedFields?: UnreadableNestedFieldDeclaration[];
};
