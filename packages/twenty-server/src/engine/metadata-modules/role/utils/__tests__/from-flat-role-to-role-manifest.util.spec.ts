import {
  RowLevelPermissionPredicateGroupLogicalOperator,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';

import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { fromFlatRoleToRoleManifest } from 'src/engine/metadata-modules/role/utils/from-flat-role-to-role-manifest.util';

const toFlatEntityMaps = (flatEntities: { universalIdentifier: string }[]) => ({
  byUniversalIdentifier: Object.fromEntries(
    flatEntities.map((flatEntity) => [
      flatEntity.universalIdentifier,
      flatEntity,
    ]),
  ),
  universalIdentifierById: Object.fromEntries(
    flatEntities.map(({ universalIdentifier }) => [
      `${universalIdentifier}-id`,
      universalIdentifier,
    ]),
  ),
  universalIdentifiersByApplicationId: {},
});

const FLAT_ROLE = {
  universalIdentifier: 'role',
  label: 'Sales',
  description: null,
  icon: null,
  canReadAllObjectRecords: true,
  objectPermissionIds: [],
  fieldPermissionIds: ['object-field-id', 'rule-field-id'],
  rowLevelPermissionRuleIds: ['rule-id'],
  rowLevelPermissionPredicateGroupIds: ['group-id'],
  rowLevelPermissionPredicateIds: ['second-id', 'first-id', 'deleted-id'],
  rolePermissionFlagIds: ['role-flag-id'],
  roleApplicationIds: ['role-application-id'],
} as unknown as FlatRole;

const buildFlatPredicate = (
  universalIdentifier: string,
  overrides: object = {},
) => ({
  universalIdentifier,
  objectMetadataUniversalIdentifier: 'company',
  rowLevelPermissionPredicateGroupUniversalIdentifier: 'group',
  rowLevelPermissionRuleUniversalIdentifier: 'rule',
  fieldMetadataUniversalIdentifier: 'owner',
  operand: RowLevelPermissionPredicateOperand.IS,
  value: null,
  positionInRowLevelPermissionPredicateGroup: 0,
  deletedAt: null,
  ...overrides,
});

const buildFlatFieldPermission = (
  universalIdentifier: string,
  overrides: object,
) => ({
  universalIdentifier,
  applicationUniversalIdentifier: '20202020-0000-4000-8000-000000000001',
  roleUniversalIdentifier: 'role',
  objectMetadataUniversalIdentifier: 'company',
  canReadFieldValue: false,
  canUpdateFieldValue: null,
  rowLevelPermissionPredicateGroupUniversalIdentifier: null,
  rowLevelPermissionRuleUniversalIdentifier: null,
  ...overrides,
});

const FLAT_ENTITY_MAPS = {
  flatObjectPermissionMaps: toFlatEntityMaps([]),
  flatFieldPermissionMaps: toFlatEntityMaps([
    buildFlatFieldPermission('object-field', {
      fieldMetadataUniversalIdentifier: 'name',
    }),
    buildFlatFieldPermission('rule-field', {
      fieldMetadataUniversalIdentifier: 'revenue',
      rowLevelPermissionPredicateGroupUniversalIdentifier: 'group',
      rowLevelPermissionRuleUniversalIdentifier: 'rule',
    }),
  ]),
  flatRowLevelPermissionRuleMaps: toFlatEntityMaps([
    {
      universalIdentifier: 'rule',
      objectMetadataUniversalIdentifier: 'company',
      canReadRecords: true,
    } as { universalIdentifier: string },
  ]),
  flatRowLevelPermissionPredicateGroupMaps: toFlatEntityMaps([
    {
      universalIdentifier: 'group',
      objectMetadataUniversalIdentifier: 'company',
      rowLevelPermissionRuleUniversalIdentifier: 'rule',
      parentRowLevelPermissionPredicateGroupUniversalIdentifier: null,
      logicalOperator: RowLevelPermissionPredicateGroupLogicalOperator.AND,
      positionInRowLevelPermissionPredicateGroup: null,
      deletedAt: null,
    } as { universalIdentifier: string },
  ]),
  flatRowLevelPermissionPredicateMaps: toFlatEntityMaps([
    buildFlatPredicate('first', {
      workspaceMemberFieldMetadataUniversalIdentifier: 'membership-company',
      workspaceMemberRelationFieldMetadataUniversalIdentifier: 'memberships',
      workspaceMemberRelationFilterValues: ['LEAD'],
    }),
    buildFlatPredicate('second', {
      positionInRowLevelPermissionPredicateGroup: 1,
    }),
    buildFlatPredicate('deleted', { deletedAt: '2026-01-01T00:00:00.000Z' }),
  ]),
  flatRolePermissionFlagMaps: toFlatEntityMaps([
    {
      universalIdentifier: 'role-flag',
      permissionFlagUniversalIdentifier: 'workflows',
    } as { universalIdentifier: string },
  ]),
  flatRoleApplicationMaps: toFlatEntityMaps([
    {
      universalIdentifier: 'role-application',
      authorizedApplicationUniversalIdentifier: 'exa',
      canAccessApplication: true,
      canAccessAllPermissionFlags: false,
    } as { universalIdentifier: string },
  ]),
} as unknown as Parameters<
  typeof fromFlatRoleToRoleManifest
>[0]['flatEntityMaps'];

describe('fromFlatRoleToRoleManifest', () => {
  it('gives the whole role, with the conditions of a rule in their order and every reference they hold', () => {
    const roleManifest = fromFlatRoleToRoleManifest({
      flatRole: FLAT_ROLE,
      flatEntityMaps: FLAT_ENTITY_MAPS,
      hasRowLevelPermissionFeature: true,
    });

    expect(roleManifest).toMatchObject({
      universalIdentifier: 'role',
      permissionFlagUniversalIdentifiers: ['workflows'],
      applicationPermissions: [
        {
          applicationUniversalIdentifier: 'exa',
          canAccessApplication: true,
          canAccessAllPermissionFlags: false,
        },
      ],
      recordsPermissions: {
        canReadAllRecords: true,
        objects: [
          {
            objectUniversalIdentifier: 'company',
            unreadableFields: ['name'],
            rowLevelRecordsPermissions: [
              {
                universalIdentifier: 'rule',
                unreadableFields: ['revenue'],
                predicateGroups: [
                  {
                    universalIdentifier: 'group',
                    predicates: [
                      {
                        universalIdentifier: 'first',
                        workspaceMemberRelationFieldUniversalIdentifier:
                          'memberships',
                        workspaceMemberRelationFilterValues: ['LEAD'],
                      },
                      { universalIdentifier: 'second' },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    });
  });

  it('leaves the rules and their field restrictions out without the row level feature', () => {
    const { recordsPermissions } = fromFlatRoleToRoleManifest({
      flatRole: FLAT_ROLE,
      flatEntityMaps: FLAT_ENTITY_MAPS,
      hasRowLevelPermissionFeature: false,
    });

    expect(recordsPermissions.objects).toHaveLength(1);
    expect(recordsPermissions.objects[0]).toMatchObject({
      unreadableFields: ['name'],
    });
    expect(recordsPermissions.objects[0]).not.toHaveProperty(
      'rowLevelRecordsPermissions',
    );
  });
});
