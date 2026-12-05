import { DEFAULT_SETTINGS_DRAFT_ROLE } from '@/settings/roles/constants/DefaultSettingsDraftRole';
import { getAdvancedObjectIdsDifferingFromDefault } from '@/settings/roles/role-permissions/object-overrides/utils/getAdvancedObjectIdsDifferingFromDefault';
import { getRoleWithObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithObjectOperations';
import { type AdvancedObjectMetadataItem } from '@/settings/roles/role-permissions/object-overrides/types/AdvancedObjectMetadataItem';
import { getRoleWithDefaultAdvancedObjectPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithDefaultAdvancedObjectPermissions';
import { hasObjectPermissionOverride } from '@/settings/roles/role-permissions/object-overrides/utils/hasObjectPermissionOverride';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { RowLevelPermissionPredicateOperand } from '~/generated-metadata/graphql';

const buildObject = ({
  id,
  universalIdentifier,
  fields = [],
}: {
  id: string;
  universalIdentifier: string;
  fields?: AdvancedObjectMetadataItem['fields'];
}): AdvancedObjectMetadataItem => ({ id, universalIdentifier, fields });

const ADVANCED_OBJECTS = [
  buildObject({
    id: 'message',
    universalIdentifier: STANDARD_OBJECTS.message.universalIdentifier,
  }),
  buildObject({
    id: 'attachment',
    universalIdentifier: STANDARD_OBJECTS.attachment.universalIdentifier,
    fields: [
      {
        id: 'target-field',
        name: 'target',
        morphRelations: [
          {
            sourceFieldMetadata: { id: 'target-message-field' },
            targetObjectMetadata: { nameSingular: 'message' },
          },
        ],
      },
    ],
  }),
  buildObject({
    id: 'blocklist',
    universalIdentifier: STANDARD_OBJECTS.blocklist.universalIdentifier,
  }),
];

const ROLE_SEEING_ALL_RECORDS = {
  ...DEFAULT_SETTINGS_DRAFT_ROLE,
  id: 'role',
  canReadAllObjectRecords: true,
  canUpdateAllObjectRecords: true,
};

describe('getRoleWithDefaultAdvancedObjectPermissions', () => {
  const defaultRole = getRoleWithDefaultAdvancedObjectPermissions({
    role: ROLE_SEEING_ALL_RECORDS,
    advancedObjectMetadataItems: ADVANCED_OBJECTS,
    canUseRowLevelPermissions: true,
  });

  it('gives no access to channel objects and leaves other objects on all objects access', () => {
    expect(defaultRole.objectPermissions).toContainEqual({
      objectMetadataId: 'message',
      canReadObjectRecords: false,
      canUpdateObjectRecords: false,
      canSoftDeleteObjectRecords: false,
      canDestroyObjectRecords: false,
    });
    expect(
      hasObjectPermissionOverride({
        role: defaultRole,
        objectMetadataId: 'blocklist',
      }),
    ).toBe(false);
  });

  it('lets the role see attachments only when they are not attached to a message', () => {
    expect(defaultRole.rowLevelPermissionRules).toEqual([
      expect.objectContaining({
        objectMetadataId: 'attachment',
        canReadRecords: true,
        canUpdateRecords: true,
        canDestroyRecords: false,
      }),
    ]);
    expect(defaultRole.rowLevelPermissionPredicates).toEqual([
      expect.objectContaining({
        fieldMetadataId: 'target-message-field',
        operand: RowLevelPermissionPredicateOperand.IS_EMPTY,
      }),
    ]);
  });

  it('adds no attachment rule to a role that cannot see all records', () => {
    const role = getRoleWithDefaultAdvancedObjectPermissions({
      role: { ...ROLE_SEEING_ALL_RECORDS, canReadAllObjectRecords: false },
      advancedObjectMetadataItems: ADVANCED_OBJECTS,
      canUseRowLevelPermissions: true,
    });

    expect(role.rowLevelPermissionRules ?? []).toEqual([]);
  });

  it('gives no access to attachments without a rule when the workspace has no row-level permissions', () => {
    const role = getRoleWithDefaultAdvancedObjectPermissions({
      role: ROLE_SEEING_ALL_RECORDS,
      advancedObjectMetadataItems: ADVANCED_OBJECTS,
      canUseRowLevelPermissions: false,
    });

    expect(role.rowLevelPermissionRules ?? []).toEqual([]);
    expect(role.objectPermissions).toContainEqual(
      expect.objectContaining({
        objectMetadataId: 'attachment',
        canReadObjectRecords: false,
      }),
    );
  });

  it('flags only the objects edited away from the default, and none after a reset', () => {
    const editedRole = getRoleWithObjectOperations({
      role: defaultRole,
      objectMetadataId: 'message',
      operations: ['canReadObjectRecords'],
    });

    expect(
      getAdvancedObjectIdsDifferingFromDefault({
        role: defaultRole,
        advancedObjectMetadataItems: ADVANCED_OBJECTS,
        canUseRowLevelPermissions: true,
      }),
    ).toEqual([]);
    expect(
      getAdvancedObjectIdsDifferingFromDefault({
        role: editedRole,
        advancedObjectMetadataItems: ADVANCED_OBJECTS,
        canUseRowLevelPermissions: true,
      }),
    ).toEqual(['message']);
    expect(
      getAdvancedObjectIdsDifferingFromDefault({
        role: getRoleWithDefaultAdvancedObjectPermissions({
          role: editedRole,
          advancedObjectMetadataItems: ADVANCED_OBJECTS,
          canUseRowLevelPermissions: true,
        }),
        advancedObjectMetadataItems: ADVANCED_OBJECTS,
        canUseRowLevelPermissions: true,
      }),
    ).toEqual([]);
  });
});
