import { FieldMetadataType } from 'twenty-shared/types';
import { IsNull } from 'typeorm';

import { type WorkspaceCacheRowsRequirement } from 'src/engine/workspace-cache/types/workspace-cache-rows-requirement.type';

export const ROLES_PERMISSIONS_ROWS_REQUIREMENT = {
  role: true,
  objectPermission: { columns: true, groupBy: ['roleId'] },
  rolePermissionFlag: { columns: true, groupBy: ['roleId'] },
  permissionFlag: true,
  fieldPermission: { columns: true, groupBy: ['roleId'] },
  rowLevelPermissionPredicate: {
    columns: true,
    groupBy: ['roleId'],
    where: { deletedAt: IsNull() },
  },
  rowLevelPermissionPredicateGroup: {
    columns: true,
    groupBy: ['roleId'],
    where: { deletedAt: IsNull() },
  },
  rowLevelPermissionRule: { columns: true, groupBy: ['roleId'] },
  objectMetadata: [
    'id',
    'isSystem',
    'universalIdentifier',
    'labelIdentifierFieldMetadataId',
  ],
  fieldMetadata: {
    columns: ['id', 'type', 'universalIdentifier', 'morphId'],
    where: { type: FieldMetadataType.MORPH_RELATION },
  },
  searchFieldMetadata: ['fieldMetadataId', 'tsVectorFieldMetadataId'],
} as const satisfies WorkspaceCacheRowsRequirement;
