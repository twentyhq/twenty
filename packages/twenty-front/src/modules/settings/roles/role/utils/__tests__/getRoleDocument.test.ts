import { DEFAULT_SETTINGS_DRAFT_ROLE } from '@/settings/roles/constants/DefaultSettingsDraftRole';
import { getRoleDocument } from '@/settings/roles/role/utils/getRoleDocument';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
import {
  RowLevelPermissionPredicateGroupLogicalOperator,
  RowLevelPermissionPredicateOperand,
} from '~/generated-metadata/graphql';

const METADATA = {
  objectMetadataItems: [
    { id: 'company-id', universalIdentifier: 'company' },
    { id: 'person-id', universalIdentifier: 'person' },
  ],
  fieldMetadataItems: [
    { id: 'company-name-id', universalIdentifier: 'company-name' },
    { id: 'company-employees-id', universalIdentifier: 'company-employees' },
    { id: 'company-city-id', universalIdentifier: 'company-city' },
  ],
  permissionFlags: [
    { key: 'ROLES', universalIdentifier: 'roles-flag' },
    { key: 'DATA_MODEL', universalIdentifier: 'data-model-flag' },
  ],
  applications: [{ id: 'exa-id', universalIdentifier: 'exa' }],
};

const ROLE: RoleWithPartialMembers = {
  ...DEFAULT_SETTINGS_DRAFT_ROLE,
  id: 'role-id',
  universalIdentifier: 'role-universal-identifier',
  label: 'Sales',
  description: null,
  canReadAllObjectRecords: true,
  canUpdateAllObjectRecords: true,
};

describe('getRoleDocument', () => {
  it('names objects, fields, flags and apps by their universal identifiers', () => {
    expect(
      getRoleDocument({
        role: {
          ...ROLE,
          permissionFlags: [
            { id: 'flag-entry-id', roleId: 'role-id', flag: 'ROLES' },
          ],
          roleApplications: [
            {
              id: 'exa-entry-id',
              roleId: 'role-id',
              authorizedApplicationId: 'exa-id',
              canAccessApplication: true,
              canAccessAllPermissionFlags: false,
            },
            {
              id: 'uninstalled-entry-id',
              roleId: 'role-id',
              authorizedApplicationId: 'uninstalled-id',
              canAccessApplication: true,
              canAccessAllPermissionFlags: true,
            },
          ],
          objectPermissions: [
            {
              objectMetadataId: 'person-id',
              canReadObjectRecords: true,
              canUpdateObjectRecords: false,
              canSoftDeleteObjectRecords: null,
              canDestroyObjectRecords: null,
            },
          ],
          fieldPermissions: [
            {
              id: 'field-permission-id',
              roleId: 'role-id',
              objectMetadataId: 'company-id',
              fieldMetadataId: 'company-name-id',
              canReadFieldValue: false,
              canUpdateFieldValue: false,
            },
            {
              id: 'cleared-field-permission-id',
              roleId: 'role-id',
              objectMetadataId: 'company-id',
              fieldMetadataId: 'company-city-id',
              canReadFieldValue: null,
              canUpdateFieldValue: null,
            },
          ],
        },
        metadata: METADATA,
      }),
    ).toEqual({
      universalIdentifier: 'role-universal-identifier',
      label: 'Sales',
      icon: '',
      canUpdateAllSettings: false,
      canAccessAllTools: false,
      canAccessAllApplications: false,
      canAccessAllInboxChannels: false,
      canBeAssignedToUsers: false,
      canBeAssignedToAgents: false,
      canBeAssignedToApiKeys: false,
      permissionFlagUniversalIdentifiers: ['roles-flag'],
      applicationPermissions: [
        {
          applicationUniversalIdentifier: 'exa',
          canAccessApplication: true,
          canAccessAllPermissionFlags: false,
        },
      ],
      recordsPermissions: {
        canReadAllRecords: true,
        canUpdateAllRecords: true,
        canSoftDeleteAllRecords: false,
        canDestroyAllRecords: false,
        objects: [
          {
            objectUniversalIdentifier: 'company',
            unreadableFields: ['company-name'],
            uneditableFields: ['company-name'],
          },
          {
            objectUniversalIdentifier: 'person',
            canReadAllRecords: true,
            canUpdateAllRecords: false,
          },
        ],
      },
    });
  });

  it('nests row level rules under their object, with the group holding field restrictions first', () => {
    const roleDocument = getRoleDocument({
      role: {
        ...ROLE,
        rowLevelPermissionRules: [
          {
            id: 'rule-id',
            universalIdentifier: 'rule',
            objectMetadataId: 'company-id',
            canReadRecords: true,
            canCreateRecords: false,
            canUpdateRecords: true,
            canSoftDeleteRecords: false,
            canDestroyRecords: false,
          },
          {
            id: 'empty-rule-id',
            universalIdentifier: 'empty-rule',
            objectMetadataId: 'company-id',
            canReadRecords: true,
            canCreateRecords: false,
            canUpdateRecords: false,
            canSoftDeleteRecords: false,
            canDestroyRecords: false,
          },
        ],
        rowLevelPermissionPredicateGroups: ['first-group', 'holder-group'].map(
          (groupId, position) => ({
            id: `${groupId}-id`,
            universalIdentifier: groupId,
            roleId: 'role-id',
            objectMetadataId: 'company-id',
            rowLevelPermissionRuleId: 'rule-id',
            parentRowLevelPermissionPredicateGroupId: null,
            logicalOperator:
              RowLevelPermissionPredicateGroupLogicalOperator.AND,
            positionInRowLevelPermissionPredicateGroup: position,
            canReadRecords: false,
            canUpdateRecords: false,
            canSoftDeleteRecords: false,
            canDestroyRecords: false,
          }),
        ),
        rowLevelPermissionPredicates: [
          {
            id: 'predicate-id',
            universalIdentifier: 'predicate',
            roleId: 'role-id',
            objectMetadataId: 'company-id',
            fieldMetadataId: 'company-employees-id',
            operand: RowLevelPermissionPredicateOperand.GREATER_THAN_OR_EQUAL,
            value: '10',
            rowLevelPermissionRuleId: 'rule-id',
            rowLevelPermissionPredicateGroupId: 'holder-group-id',
            positionInRowLevelPermissionPredicateGroup: 0,
          },
        ],
        rowLevelPermissionFieldPermissions: [
          {
            id: 'rule-field-permission-id',
            roleId: 'role-id',
            objectMetadataId: 'company-id',
            fieldMetadataId: 'company-city-id',
            rowLevelPermissionPredicateGroupId: 'holder-group-id',
            canReadFieldValue: false,
            canUpdateFieldValue: null,
          },
        ],
      },
      metadata: METADATA,
    });

    expect(roleDocument.recordsPermissions.objects).toEqual([
      {
        objectUniversalIdentifier: 'company',
        rowLevelRecordsPermissions: [
          {
            universalIdentifier: 'rule',
            canReadRecords: true,
            canCreateRecords: false,
            canUpdateRecords: true,
            canSoftDeleteRecords: false,
            canDestroyRecords: false,
            predicates: [],
            predicateGroups: [
              expect.objectContaining({
                universalIdentifier: 'holder-group',
                predicates: [
                  expect.objectContaining({
                    universalIdentifier: 'predicate',
                    fieldUniversalIdentifier: 'company-employees',
                    operand: 'GREATER_THAN_OR_EQUAL',
                    value: '10',
                  }),
                ],
              }),
              expect.objectContaining({ universalIdentifier: 'first-group' }),
            ],
            unreadableFields: ['company-city'],
          },
        ],
      },
    ]);
  });

  it('gives the same document whatever the order of the draft lists', () => {
    const fieldPermissions = ['company-name-id', 'company-city-id'].map(
      (fieldMetadataId) => ({
        id: `${fieldMetadataId}-permission`,
        roleId: 'role-id',
        objectMetadataId: 'company-id',
        fieldMetadataId,
        canReadFieldValue: false,
      }),
    );

    expect(
      getRoleDocument({
        role: { ...ROLE, fieldPermissions },
        metadata: METADATA,
      }),
    ).toEqual(
      getRoleDocument({
        role: { ...ROLE, fieldPermissions: fieldPermissions.toReversed() },
        metadata: METADATA,
      }),
    );
  });
});
