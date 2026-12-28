import {
  FieldMetadataType,
  type ObjectRecordsPermissions,
  RowLevelPermissionPredicateOperand,
  type RowLevelRecordsPermissions,
} from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { NO_ROLE_RECORDS_PERMISSIONS } from 'src/engine/permissions/internal/constants/no-role-records-permissions.constant';
import { resolveUnreadableFieldsOnMatchingRecords } from 'src/engine/permissions/internal/field-access/utils/resolve-unreadable-fields-on-matching-records.util';
import { withComputedRecordPermissions } from 'src/engine/permissions/internal/combine/utils/__tests__/utils/with-computed-record-permissions.util';
import { withRlsWorkspaceMemberPredicates } from 'src/engine/permissions/internal/rls/utils/with-rls-workspace-member-predicates.util';

const OBJECT_METADATA_ID = 'invoice-object-id';
const MEMBER_ROLE_ID = 'member-role-id';
const AGENT_ROLE_ID = 'agent-role-id';

const invoice = getFlatObjectMetadataMock({
  id: OBJECT_METADATA_ID,
  universalIdentifier: OBJECT_METADATA_ID,
  fieldIds: ['name-field-id', 'secret-field-id', 'amount-field-id'],
});

const flatFieldMetadataMaps = [
  { id: 'name-field-id', name: 'name' },
  { id: 'secret-field-id', name: 'secret' },
  { id: 'amount-field-id', name: 'amount' },
].reduce(
  (maps, { id, name }) =>
    addFlatEntityToFlatEntityMapsOrThrow({
      flatEntity: getFlatFieldMetadataMock({
        id,
        universalIdentifier: id,
        objectMetadataId: OBJECT_METADATA_ID,
        type: FieldMetadataType.TEXT,
        name,
      }),
      flatEntityMaps: maps,
    }),
  createEmptyFlatEntityMaps(),
);

const buildRule = ({
  roleId,
  ruleId,
  value,
  unreadableFields,
}: {
  roleId: string;
  ruleId: string;
  value: string;
  unreadableFields: string[];
}): RowLevelRecordsPermissions => ({
  ruleId,
  canCreateRecords: false,
  canReadRecords: true,
  canUpdateRecords: false,
  canSoftDeleteRecords: false,
  canDestroyRecords: false,
  predicateGroups: [],
  predicates: [
    {
      id: `${ruleId}-predicate`,
      universalIdentifier: `${ruleId}-predicate`,
      roleId,
      objectMetadataId: OBJECT_METADATA_ID,
      fieldMetadataId: 'name-field-id',
      relationFieldMetadataId: null,
      rowLevelPermissionPredicateGroupId: null,
      operand: RowLevelPermissionPredicateOperand.IS,
      value,
      subFieldName: null,
      workspaceMemberFieldMetadataId: null,
      workspaceMemberSubFieldName: null,
    },
  ],
  unreadableFields,
  uneditableFields: unreadableFields,
});

const buildObjectRecordsPermissions = (
  rowLevelRecordsPermissions: RowLevelRecordsPermissions[],
): ObjectRecordsPermissions => ({
  canCreateAllRecords: false,
  canReadAllRecords: false,
  canUpdateAllRecords: false,
  canSoftDeleteAllRecords: false,
  canDestroyAllRecords: false,
  unreadableFields: [],
  uneditableFields: [],
  rowLevelRecordsPermissions,
});

const resolve = ({
  memberRules,
  agentRules = [],
}: {
  memberRules: RowLevelRecordsPermissions[];
  agentRules?: RowLevelRecordsPermissions[];
}) =>
  resolveUnreadableFieldsOnMatchingRecords({
    ...withComputedRecordPermissions({
      principals: {
        workspaceId: 'workspace-id',
        mainPrincipal: {
          type: 'workspaceMember',
          userWorkspaceId: 'user-workspace-id',
          roleIds: [MEMBER_ROLE_ID],
          workspaceMemberId: 'member-id',
        },
        limitingPrincipal: {
          type: 'agent',
          agentId: 'agent-id',
          roleId: AGENT_ROLE_ID,
        },
        applicationPrincipal: { type: 'customApplication' },
      },
      metadataMaps: withRlsWorkspaceMemberPredicates({
        flatObjectMetadataMaps: addFlatEntityToFlatEntityMapsOrThrow({
          flatEntity: invoice,
          flatEntityMaps: createEmptyFlatEntityMaps(),
        }),
        flatFieldMetadataMaps,
        flatFieldMetadataOptionMaps: createEmptyFlatEntityMaps(),
        featureFlagsMap: {},
        rolesPermissions: {
          [MEMBER_ROLE_ID]: {
            ...NO_ROLE_RECORDS_PERMISSIONS,
            objects: {
              [OBJECT_METADATA_ID]: buildObjectRecordsPermissions(memberRules),
            },
          },
          [AGENT_ROLE_ID]: {
            ...NO_ROLE_RECORDS_PERMISSIONS,
            objects: {
              [OBJECT_METADATA_ID]: {
                ...buildObjectRecordsPermissions(agentRules),
                canReadAllRecords: agentRules.length === 0,
              },
            },
          },
        },
      }),
    }),
    flatObjectMetadata: invoice,
    records: [],
    findRelationJoinValues: jest.fn(),
  });

describe('resolveUnreadableFieldsOnMatchingRecords', () => {
  it('should join the hidden fields and filters of the main and limiting roles', async () => {
    expect(
      await resolve({
        memberRules: [
          buildRule({
            roleId: MEMBER_ROLE_ID,
            ruleId: 'member-rule-id',
            value: 'member-invoice',
            unreadableFields: ['secret-field-id'],
          }),
        ],
        agentRules: [
          buildRule({
            roleId: AGENT_ROLE_ID,
            ruleId: 'agent-rule-id',
            value: 'agent-invoice',
            unreadableFields: ['amount-field-id'],
          }),
        ],
      }),
    ).toEqual([
      {
        fieldMetadataIds: ['secret-field-id', 'amount-field-id'],
        recordFilter: {
          and: [
            { name: { eq: 'member-invoice' } },
            { name: { eq: 'agent-invoice' } },
          ],
        },
      },
    ]);
  });

  it('should return every rule with its hidden fields, including a rule hiding nothing', async () => {
    expect(
      await resolve({
        memberRules: [
          buildRule({
            roleId: MEMBER_ROLE_ID,
            ruleId: 'first-rule-id',
            value: 'first-invoice',
            unreadableFields: ['secret-field-id'],
          }),
          buildRule({
            roleId: MEMBER_ROLE_ID,
            ruleId: 'second-rule-id',
            value: 'second-invoice',
            unreadableFields: [],
          }),
          buildRule({
            roleId: MEMBER_ROLE_ID,
            ruleId: 'third-rule-id',
            value: 'third-invoice',
            unreadableFields: ['amount-field-id'],
          }),
        ],
      }),
    ).toEqual([
      {
        fieldMetadataIds: ['secret-field-id'],
        recordFilter: { name: { eq: 'first-invoice' } },
      },
      {
        fieldMetadataIds: [],
        recordFilter: { name: { eq: 'second-invoice' } },
      },
      {
        fieldMetadataIds: ['amount-field-id'],
        recordFilter: { name: { eq: 'third-invoice' } },
      },
    ]);
  });
});
