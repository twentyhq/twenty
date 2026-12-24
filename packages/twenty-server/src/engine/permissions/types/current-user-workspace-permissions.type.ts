import { type UserWorkspacePermissions } from 'src/engine/permissions/internal/types/user-workspace-permissions.type';

export type CurrentUserWorkspacePermissions = UserWorkspacePermissions & {
  objectMetadataIdsWithReadableRecords: Set<string>;
  unauthorizedApplicationIds: string[];
};
