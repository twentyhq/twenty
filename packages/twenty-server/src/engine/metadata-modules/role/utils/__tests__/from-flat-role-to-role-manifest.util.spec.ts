import {
  RowLevelPermissionPredicateGroupLogicalOperator,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';

import { type FlatFieldPermission } from 'src/engine/metadata-modules/flat-field-permission/types/flat-field-permission.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { type FlatRowLevelPermissionPredicate } from 'src/engine/metadata-modules/row-level-permission-predicate/types/flat-row-level-permission-predicate.type';
import { fromFlatRoleToRoleManifest } from 'src/engine/metadata-modules/role/utils/from-flat-role-to-role-manifest.util';

const toFlatEntityMaps = <TFlatEntity extends { universalIdentifier: string }>(
  flatEntities: TFlatEntity[],
) => ({
  byUniversalIdentifier: Object.fromEntries(
    flatEntities.map((flatEntity) => [
      flatEntity.universalIdentifier,
      flatEntity,
    ]),
  ),
  universalIdentifierById: {},
  universalIdentifiersByApplicationId: {},
});

const FLAT_ROLE = {
  universalIdentifier: 'role',
  label: 'Sales',
  description: null,
  icon: null,
  canReadAllObjectRecords: true,
  objectPermissionUniversalIdentifiers: [],
  fieldPermissionUniversalIdentifiers: [
    'object-field',
    'rule-field',
    'legacy-field',
  ],
  rowLevelPermissionRuleUniversalIdentifiers: ['rule'],
  rowLevelPermissionPredicateGroupUniversalIdentifiers: ['group'],
  rowLevelPermissionPredicateUniversalIdentifiers: [
    'second',
    'first',
    'deleted',
  ],
  rolePermissionFlagUniversalIdentifiers: ['role-flag'],
  roleApplicationUniversalIdentifiers: ['role-application'],
} as unknown as FlatRole;

const buildFlatPredicate = (
  overrides: Partial<FlatRowLevelPermissionPredicate> & {
    universalIdentifier: string;
  },
) => ({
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
  overrides: Partial<FlatFieldPermission> & { universalIdentifier: string },
) => ({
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
    buildFlatFieldPermission({
      universalIdentifier: 'object-field',
      fieldMetadataUniversalIdentifier: 'name',
    }),
    buildFlatFieldPermission({
      universalIdentifier: 'rule-field',
      fieldMetadataUniversalIdentifier: 'revenue',
      rowLevelPermissionPredicateGroupUniversalIdentifier: 'group',
      rowLevelPermissionRuleUniversalIdentifier: 'rule',
    }),
    buildFlatFieldPermission({
      universalIdentifier: 'legacy-field',
      fieldMetadataUniversalIdentifier: 'address',
      rowLevelPermissionPredicateGroupUniversalIdentifier: 'group-without-rule',
    }),
  ]),
  flatRowLevelPermissionRuleMaps: toFlatEntityMaps([
    {
      universalIdentifier: 'rule',
      objectMetadataUniversalIdentifier: 'company',
      canReadRecords: true,
    },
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
    },
  ]),
  flatRowLevelPermissionPredicateMaps: toFlatEntityMaps([
    buildFlatPredicate({
      universalIdentifier: 'first',
      workspaceMemberFieldMetadataUniversalIdentifier: 'membership-company',
      workspaceMemberRelationFieldMetadataUniversalIdentifier: 'memberships',
      workspaceMemberRelationFilterValues: ['LEAD'],
    }),
    buildFlatPredicate({
      universalIdentifier: 'second',
      positionInRowLevelPermissionPredicateGroup: 1,
    }),
    buildFlatPredicate({
      universalIdentifier: 'deleted',
      deletedAt: '2026-01-01T00:00:00.000Z',
    }),
  ]),
  flatRolePermissionFlagMaps: toFlatEntityMaps([
    {
      universalIdentifier: 'role-flag',
      permissionFlagUniversalIdentifier: 'workflows',
    },
  ]),
  flatRoleApplicationMaps: toFlatEntityMaps([
    {
      universalIdentifier: 'role-application',
      authorizedApplicationUniversalIdentifier: 'exa',
      canAccessApplication: true,
      canAccessAllPermissionFlags: false,
    },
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

  it('leaves out the identifiers of stored rows, which saveRole finds by itself', () => {
    const roleManifest = fromFlatRoleToRoleManifest({
      flatRole: FLAT_ROLE,
      flatEntityMaps: FLAT_ENTITY_MAPS,
      hasRowLevelPermissionFeature: true,
    });

    expect(JSON.stringify(roleManifest)).not.toContain(
      'fieldPermissionIdentifiers',
    );
  });

  it('does not hide a field on the whole object when only a condition group without a rule hides it', () => {
    const { recordsPermissions } = fromFlatRoleToRoleManifest({
      flatRole: FLAT_ROLE,
      flatEntityMaps: FLAT_ENTITY_MAPS,
      hasRowLevelPermissionFeature: true,
    });

    expect(recordsPermissions.objects[0].unreadableFields).toEqual(['name']);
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
