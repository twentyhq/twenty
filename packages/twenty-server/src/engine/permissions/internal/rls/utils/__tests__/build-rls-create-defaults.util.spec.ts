/* @license Enterprise */

import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  FeatureFlagKey,
  FieldMetadataType,
  type ObjectRecordsPermissions,
  type RowLevelPermissionPredicate,
  RowLevelPermissionPredicateGroupLogicalOperator,
  RowLevelPermissionPredicateOperand,
  type RowLevelRecordsPermissions,
} from 'twenty-shared/types';

import { type FlatWorkspaceMember } from 'src/engine/core-modules/user/types/flat-workspace-member.type';
import { RelationType } from 'src/engine/metadata-modules/field-metadata/interfaces/relation-type.interface';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type SyncableFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { NO_ROLE_RECORDS_PERMISSIONS } from 'src/engine/permissions/internal/constants/no-role-records-permissions.constant';
import { buildRlsCreateDefaults } from 'src/engine/permissions/internal/rls/utils/build-rls-create-defaults.util';

const buildMaps = <TFlatEntity extends SyncableFlatEntity>(
  entities: TFlatEntity[],
) =>
  entities.reduce<FlatEntityMaps<TFlatEntity>>(
    (maps, entity) =>
      addFlatEntityToFlatEntityMapsOrThrow({
        flatEntity: entity,
        flatEntityMaps: maps,
      }),
    createEmptyFlatEntityMaps(),
  );

const company = getFlatObjectMetadataMock({
  id: 'company',
  nameSingular: 'company',
  universalIdentifier: 'company',
  fieldIds: ['region', 'status', 'owner'],
});
const memberObject = getFlatObjectMetadataMock({
  id: 'member',
  nameSingular: 'workspaceMember',
  universalIdentifier: STANDARD_OBJECTS.workspaceMember.universalIdentifier,
  fieldIds: ['memberRegion', 'memberId'],
});
const memberId = '11111111-1111-4111-8111-111111111111';
const member = { id: memberId, region: 'West' };
const field = (
  id: string,
  type: FieldMetadataType,
  objectMetadataId = company.id,
  name = id,
) =>
  getFlatFieldMetadataMock({
    id,
    name,
    universalIdentifier: id,
    objectMetadataId,
    type,
  });

const flatFieldMetadataMaps = buildMaps([
  field('region', FieldMetadataType.TEXT),
  field('status', FieldMetadataType.SELECT),
  field('memberRegion', FieldMetadataType.TEXT, memberObject.id, 'region'),
  field('memberId', FieldMetadataType.UUID, memberObject.id, 'id'),
  getFlatFieldMetadataMock({
    id: 'owner',
    name: 'accountOwner',
    universalIdentifier: 'owner',
    objectMetadataId: company.id,
    type: FieldMetadataType.RELATION,
    settings: { relationType: RelationType.MANY_TO_ONE },
    relationTargetObjectMetadataId: memberObject.id,
  }),
]);

const regionPredicate: RowLevelPermissionPredicate = {
  id: 'region-rule',
  roleId: 'role',
  objectMetadataId: company.id,
  fieldMetadataId: 'region',
  operand: RowLevelPermissionPredicateOperand.IS,
  value: null,
  subFieldName: null,
  workspaceMemberFieldMetadataId: 'memberRegion',
  workspaceMemberSubFieldName: null,
  rowLevelPermissionPredicateGroupId: null,
};
const rule: RowLevelRecordsPermissions = {
  ruleId: 'rule',
  canCreateRecords: true,
  canReadRecords: true,
  canUpdateRecords: false,
  canSoftDeleteRecords: false,
  canDestroyRecords: false,
  predicates: [regionPredicate],
  predicateGroups: [],
  unreadableFields: [],
  uneditableFields: [],
};
const permissions: ObjectRecordsPermissions = {
  canCreateAllRecords: false,
  canReadAllRecords: true,
  canUpdateAllRecords: false,
  canSoftDeleteAllRecords: false,
  canDestroyAllRecords: false,
  unreadableFields: [],
  uneditableFields: [],
};

const defaults = ({
  rules = [rule],
  memberPermissions,
  companyPermissions,
  privateRecordsEnabled = false,
}: {
  rules?: RowLevelRecordsPermissions[];
  memberPermissions?: Partial<ObjectRecordsPermissions>;
  privateRecordsEnabled?: boolean;
  companyPermissions?: Partial<ObjectRecordsPermissions>;
} = {}) =>
  buildRlsCreateDefaults({
    principals: {
      workspaceId: 'workspace',
      mainPrincipal: {
        type: 'workspaceMember',
        workspaceMemberId: memberId,
        roleIds: ['role'],
      },
      applicationPrincipal: { type: 'customApplication' },
    },
    flatObjectMetadata: company,
    operationType: 'create',
    computedRecordPermissions: {
      ...NO_ROLE_RECORDS_PERMISSIONS,
      objects: {
        [company.id]: {
          ...permissions,
          unreadableFields: ['region'],
          uneditableFields: company.fieldIds,
          rowLevelRecordsPermissions: rules,
          ...companyPermissions,
        },
        [memberObject.id]: { ...permissions, ...memberPermissions },
      },
    },
    metadataMaps: {
      flatFieldMetadataMaps,
      flatObjectMetadataMaps: buildMaps([company, memberObject]),
      flatFieldMetadataOptionMaps: createEmptyFlatEntityMaps(),
      flatWorkspaceMemberMaps: {
        byId: {
          [memberId]: member as FlatWorkspaceMember & typeof member,
        },
        idByUserId: {},
        idByUserWorkspaceId: {},
        userWorkspaceIdByUserId: {},
      },
      featureFlagsMap: {
        [FeatureFlagKey.IS_PRIVATE_RECORDS_ENABLED]: privateRecordsEnabled,
      },
      rolesPermissions: {},
      rlsWorkspaceMemberPredicates: { bound: [], relation: [] },
    },
  });

describe('buildRlsCreateDefaults', () => {
  it('resolves a readable member field, a static select and the current owner together', () => {
    const status = {
      ...regionPredicate,
      id: 'status-rule',
      fieldMetadataId: 'status',
      workspaceMemberFieldMetadataId: null,
      value: ['OPEN'],
    };
    const owner = {
      ...regionPredicate,
      id: 'owner-rule',
      fieldMetadataId: 'owner',
      workspaceMemberFieldMetadataId: 'memberId',
    };
    const predicates = [regionPredicate, status, owner];

    expect(defaults({ rules: [{ ...rule, predicates }] })).toEqual({
      region: 'West',
      status: 'OPEN',
      accountOwnerId: memberId,
    });
  });

  it.each([
    { memberPermissions: { unreadableFields: ['memberRegion'] } },
    { memberPermissions: { canReadAllRecords: false } },
    {
      companyPermissions: {
        uneditableFields: ['status'],
        unreadableFields: [],
      },
    },
    { companyPermissions: { canCreateAllRecords: true } },
    { rules: [rule, { ...rule, ruleId: 'other' }] },
    { privateRecordsEnabled: true },
  ])(
    'skips the member default with restrictions or alternatives %j',
    (overrides) => {
      expect(defaults(overrides)).toBeUndefined();
    },
  );

  it('does not choose a value inside an OR group', () => {
    const predicates = [
      { ...regionPredicate, rowLevelPermissionPredicateGroupId: 'or' },
    ];
    const group = {
      id: 'or',
      roleId: 'role',
      objectMetadataId: company.id,
      logicalOperator: RowLevelPermissionPredicateGroupLogicalOperator.OR,
      parentRowLevelPermissionPredicateGroupId: null,
      positionInRowLevelPermissionPredicateGroup: null,
      canReadRecords: true,
      canUpdateRecords: false,
      canSoftDeleteRecords: false,
      canDestroyRecords: false,
    };

    expect(
      defaults({ rules: [{ ...rule, predicates, predicateGroups: [group] }] }),
    ).toBeUndefined();
  });

  it.each([
    { operand: RowLevelPermissionPredicateOperand.IS_NOT },
    { workspaceMemberRelationFieldMetadataId: 'team' },
    { relationFieldMetadataId: 'company' },
    {
      fieldMetadataId: 'status',
      workspaceMemberFieldMetadataId: null,
      value: ['OPEN', 'CLOSED'],
    },
  ])('skips non-deterministic or indirect predicates %j', (predicate) => {
    const predicates = [{ ...regionPredicate, ...predicate }];

    expect(defaults({ rules: [{ ...rule, predicates }] })).toBeUndefined();
  });
});
