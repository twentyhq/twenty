import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { getObjectFieldsSelectState } from '@/settings/roles/role-permissions/field-permissions/utils/getObjectFieldsSelectState';
import { FieldMetadataType } from 'twenty-shared/types';
import { type FieldPermission } from '~/generated-metadata/graphql';

const buildField = ({
  id,
  ...overrides
}: Pick<FieldMetadataItem, 'id'> &
  Partial<FieldMetadataItem>): FieldMetadataItem => ({
  id,
  name: id,
  label: id,
  universalIdentifier: id,
  type: FieldMetadataType.TEXT,
  createdAt: '',
  updatedAt: '',
  isNullable: true,
  isUIEditable: true,
  isSystem: false,
  ...overrides,
});

const OBJECT_METADATA_ITEM: Pick<
  EnrichedObjectMetadataItem,
  'fields' | 'labelIdentifierFieldMetadataId'
> = {
  labelIdentifierFieldMetadataId: 'name',
  fields: [
    buildField({ id: 'name' }),
    buildField({ id: 'city' }),
    buildField({ id: 'createdBy', isUIEditable: false, isSystem: true }),
  ],
};

const buildFieldPermission = ({
  fieldMetadataId,
  ...overrides
}: Pick<FieldPermission, 'fieldMetadataId'> &
  Partial<FieldPermission>): FieldPermission => ({
  id: `permission-${fieldMetadataId}`,
  fieldMetadataId,
  objectMetadataId: 'object',
  roleId: 'role',
  ...overrides,
});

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
          buildFieldPermission({
            fieldMetadataId: 'city',
            canReadFieldValue: false,
          }),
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
        buildFieldPermission({
          fieldMetadataId: 'name',
          canReadFieldValue: false,
        }),
      ],
      mode: 'read',
    });

    expect(allowedFieldIds).toEqual(['city', 'createdBy', 'name']);
  });
});
