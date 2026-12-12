import { type RoleManifest } from 'twenty-shared/application';

export type BaseAccessRolePrincipalIdentity =
  | { type: 'userWorkspace'; userWorkspaceId: string }
  | { type: 'application'; applicationId: string }
  // TODO(@charlesBochet): remove the API key channel visibility exemption after 2026-11-30
  | { type: 'apiKeys' };

export type BaseAccessRolePrincipal =
  | Exclude<BaseAccessRolePrincipalIdentity, { type: 'application' }>
  | { type: 'application'; applicationId: string; roleId: string };

export type UnreadableNestedFieldDeclaration = {
  objectUniversalIdentifier: string;
  fieldUniversalIdentifier: string;
  sourceFieldUniversalIdentifier: string;
};

export type PrincipalBaseAccessRole = {
  principal: BaseAccessRolePrincipal;
  recordsPermissions: RoleManifest['recordsPermissions'];
  unreadableNestedFields?: UnreadableNestedFieldDeclaration[];
};
