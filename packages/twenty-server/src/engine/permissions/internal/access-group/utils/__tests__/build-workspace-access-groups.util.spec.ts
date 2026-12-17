import {
  type ObjectRecordsPermissions,
  RowLevelPermissionPredicateGroupLogicalOperator,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { buildWorkspaceAccessGroups } from 'src/engine/permissions/internal/access-group/utils/build-workspace-access-groups.util';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

const OBJECT_ID = 'object-id';
const BROKEN_ROLE_ID = 'broken';

const flatObjectMetadataMaps = addFlatEntityToFlatEntityMapsOrThrow({
  flatEntity: getFlatObjectMetadataMock({
    id: OBJECT_ID,
    universalIdentifier: OBJECT_ID,
  }),
  flatEntityMaps: createEmptyFlatEntityMaps(),
});

const noAccess: ObjectRecordsPermissions = {
  canCreateAllRecords: false,
  canReadAllRecords: false,
  canUpdateAllRecords: false,
  canSoftDeleteAllRecords: false,
  canDestroyAllRecords: false,
  unreadableFields: [],
  uneditableFields: [],
};

const buildRoleRecordsPermissions = (
  objectRecordsPermissions: ObjectRecordsPermissions,
): RoleRecordsPermissions => ({
  canReadAllRecords: false,
  canUpdateAllRecords: false,
  canSoftDeleteAllRecords: false,
  canDestroyAllRecords: false,
  objects: { [OBJECT_ID]: objectRecordsPermissions },
});

const rolesPermissions: Record<string, RoleRecordsPermissions> = {
  healthy: buildRoleRecordsPermissions({
    ...noAccess,
    canReadAllRecords: true,
  }),
  [BROKEN_ROLE_ID]: buildRoleRecordsPermissions({
    ...noAccess,
    rowLevelRecordsPermissions: [
      {
        ruleId: 'rule',
        canCreateRecords: false,
        canReadRecords: true,
        canUpdateRecords: false,
        canSoftDeleteRecords: false,
        canDestroyRecords: false,
        predicates: [
          {
            id: 'stale',
            fieldMetadataId: 'field-id',
            objectMetadataId: OBJECT_ID,
            operand: RowLevelPermissionPredicateOperand.IS,
            value: null,
            subFieldName: null,
            rowLevelPermissionPredicateGroupId: 'rule',
            workspaceMemberFieldMetadataId: 'gone-field',
            workspaceMemberSubFieldName: null,
            roleId: BROKEN_ROLE_ID,
          },
        ],
        predicateGroups: [
          {
            id: 'rule',
            logicalOperator:
              RowLevelPermissionPredicateGroupLogicalOperator.AND,
            objectMetadataId: OBJECT_ID,
            parentRowLevelPermissionPredicateGroupId: null,
            positionInRowLevelPermissionPredicateGroup: null,
            canReadRecords: true,
            canUpdateRecords: false,
            canSoftDeleteRecords: false,
            canDestroyRecords: false,
            roleId: BROKEN_ROLE_ID,
          },
        ],
        unreadableFields: [],
        uneditableFields: [],
      },
    ],
  }),
};

const workspaceMember = { id: 'member' };

describe('buildWorkspaceAccessGroups', () => {
  it('should report a role it cannot compute and still build the others', () => {
    const { accessGroups, hasFailures } = buildWorkspaceAccessGroups({
      rolesPermissions,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps: createEmptyFlatEntityMaps(),
      userWorkspaceRoleMap: { 'user-workspace': [BROKEN_ROLE_ID] },
      flatWorkspaceMemberMaps: {
        idByUserWorkspaceId: { 'user-workspace': workspaceMember.id },
        byId: { [workspaceMember.id]: workspaceMember },
      },
    });

    expect(accessGroups.map(({ type }) => type)).toEqual(['ALL_RECORDS']);
    expect(hasFailures).toBe(true);
  });
});
