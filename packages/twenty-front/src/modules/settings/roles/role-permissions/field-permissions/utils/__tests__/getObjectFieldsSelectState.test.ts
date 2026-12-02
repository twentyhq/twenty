import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getObjectFieldsSelectState } from '@/settings/roles/role-permissions/field-permissions/utils/getObjectFieldsSelectState';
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
  labelIdentifierFieldMetadataId: 'name',
  fields: [
    buildField('name'),
    buildField('city'),
    buildField('createdBy', { isUIEditable: false }),
  ],
} as unknown as Pick<
  EnrichedObjectMetadataItem,
  'fields' | 'labelIdentifierFieldMetadataId'
>;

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

describe('getObjectFieldsSelectState', () => {
  it('allows every field and locks the label identifier and read-only fields when seeing', () => {
    const { allowedFieldIds, lockedReasonByFieldId } =
      getObjectFieldsSelectState({
        objectMetadataItem: OBJECT_METADATA_ITEM,
        fieldPermissions: [],
        mode: 'read',
      });

    expect(allowedFieldIds).toEqual(['city', 'createdBy', 'name']);
    expect(Object.keys(lockedReasonByFieldId).sort()).toEqual([
      'createdBy',
      'name',
    ]);
  });

  it('treats a field that cannot be seen as not editable, and locks read-only fields', () => {
    const { allowedFieldIds, lockedReasonByFieldId } =
      getObjectFieldsSelectState({
        objectMetadataItem: OBJECT_METADATA_ITEM,
        fieldPermissions: [
          buildFieldPermission('city', { canReadFieldValue: false }),
        ],
        mode: 'update',
      });

    expect(allowedFieldIds).toEqual(['createdBy', 'name']);
    expect(Object.keys(lockedReasonByFieldId).sort()).toEqual([
      'city',
      'createdBy',
    ]);
  });

  it('counts the label identifier as seen even when a stale restriction hides it', () => {
    const { allowedFieldIds } = getObjectFieldsSelectState({
      objectMetadataItem: OBJECT_METADATA_ITEM,
      fieldPermissions: [
        buildFieldPermission('name', { canReadFieldValue: false }),
      ],
      mode: 'read',
    });

    expect(allowedFieldIds).toEqual(['city', 'createdBy', 'name']);
  });
});
