import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getRecordLevelPermissionFieldsSelectState } from '@/settings/roles/role-permissions/field-permissions/utils/getRecordLevelPermissionFieldsSelectState';
import { FieldMetadataType } from 'twenty-shared/types';
import { type FieldPermission } from '~/generated-metadata/graphql';

const buildField = (id: string, overrides: Record<string, unknown> = {}) => ({
  id,
  name: id,
  label: id,
  type: FieldMetadataType.TEXT,
  isNullable: true,
  isUIEditable: true,
  isSystem: false,
  ...overrides,
});

const OBJECT_METADATA_ITEM = {
  fields: [
    buildField('city'),
    buildField('email'),
    buildField('name', { isNullable: false }),
    buildField('target', { type: FieldMetadataType.MORPH_RELATION }),
  ],
} as unknown as Pick<EnrichedObjectMetadataItem, 'fields'>;

const buildFieldPermission = (
  fieldMetadataId: string,
  overrides: Partial<FieldPermission>,
) =>
  ({
    id: `permission-${fieldMetadataId}`,
    fieldMetadataId,
    objectMetadataId: 'object',
    roleId: 'role',
    ...overrides,
  }) as FieldPermission;

describe('getRecordLevelPermissionFieldsSelectState', () => {
  it('locks required fields and morph relations, which the server rejects on a record-level permission', () => {
    const { allowedFieldIds, lockedReasonByFieldId } =
      getRecordLevelPermissionFieldsSelectState({
        objectMetadataItem: OBJECT_METADATA_ITEM,
        roleFieldPermissions: [],
        recordLevelPermissionFieldPermissions: [
          buildFieldPermission('city', { canReadFieldValue: false }),
        ],
        mode: 'read',
      });

    expect(allowedFieldIds).toEqual(['email', 'name', 'target']);
    expect(Object.keys(lockedReasonByFieldId).sort()).toEqual([
      'name',
      'target',
    ]);
  });

  it('locks a field the role cannot see on any record and does not count it as allowed', () => {
    const { allowedFieldIds, lockedReasonByFieldId } =
      getRecordLevelPermissionFieldsSelectState({
        objectMetadataItem: OBJECT_METADATA_ITEM,
        roleFieldPermissions: [
          buildFieldPermission('email', { canReadFieldValue: false }),
        ],
        recordLevelPermissionFieldPermissions: [],
        mode: 'read',
      });

    expect(allowedFieldIds).toEqual(['city', 'name', 'target']);
    expect(lockedReasonByFieldId.email).toBeDefined();
  });
});
