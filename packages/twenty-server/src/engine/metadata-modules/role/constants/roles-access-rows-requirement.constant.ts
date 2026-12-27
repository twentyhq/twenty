import { type WorkspaceCacheRowsRequirement } from 'src/engine/workspace-cache/types/workspace-cache-rows-requirement.type';

export const ROLES_ACCESS_ROWS_REQUIREMENT = {
  role: [
    'id',
    'canUpdateAllSettings',
    'canAccessAllTools',
    'canAccessAllApplications',
  ],
  rolePermissionFlag: { columns: true, groupBy: ['roleId'] },
  permissionFlag: ['id', 'universalIdentifier'],
  roleApplication: { columns: true, groupBy: ['roleId'] },
  application: ['id', 'universalIdentifier'],
} as const satisfies WorkspaceCacheRowsRequirement;
