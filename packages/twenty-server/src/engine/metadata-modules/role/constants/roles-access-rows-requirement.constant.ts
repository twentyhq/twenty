import { type WorkspaceCacheRowsRequirement } from 'src/engine/workspace-cache/types/workspace-cache-rows-requirement.type';

export const ROLES_ACCESS_ROWS_REQUIREMENT = {
  role: [
    'id',
    'canUpdateAllSettings',
    'canAccessAllTools',
    'canAccessAllApplications',
  ],
  rolePermissionFlag: {
    columns: ['id', 'flag', 'permissionFlagId', 'scope'],
    groupBy: ['roleId'],
  },
  permissionFlag: ['id', 'universalIdentifier'],
  roleApplication: { columns: true, groupBy: ['roleId'] },
  application: ['id', 'universalIdentifier'],
} as const satisfies WorkspaceCacheRowsRequirement;
