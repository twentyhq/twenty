import { type SaveRoleInput } from 'src/engine/metadata-modules/role/tools/schemas/save-role-input.schema';

// Names only: with every role listed, the full access of each would not fit in one answer
export const toRoleOverview = ({
  objects = [],
  permissionFlags = [],
  applications = [],
  ...role
}: SaveRoleInput & { isEditable: boolean }) => ({
  ...role,
  objectsWithOwnAccess: objects.map(({ objectName }) => objectName),
  grantedPermissionFlags: permissionFlags.map(({ key }) => key),
  applicationsWithOwnAccess: applications.map(
    ({ applicationName }) => applicationName,
  ),
});
