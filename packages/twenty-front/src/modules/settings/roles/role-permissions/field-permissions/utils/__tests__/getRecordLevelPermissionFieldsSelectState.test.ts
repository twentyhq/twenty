import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { getRecordLevelPermissionFieldsSelectState } from '@/settings/roles/role-permissions/field-permissions/utils/getRecordLevelPermissionFieldsSelectState';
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

const OBJECT_METADATA_ITEM: Pick<EnrichedObjectMetadataItem, 'fields'> = {
  fields: [
    buildField({ id: 'city' }),
    buildField({ id: 'email' }),
    buildField({ id: 'name', isNullable: false }),
    buildField({ id: 'target', type: FieldMetadataType.MORPH_RELATION }),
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

describe('getRecordLevelPermissionFieldsSelectState', () => {
  it('locks required fields and morph relations, which the server rejects on a record-level permission', () => {
    const { allowedFieldIds, lockedReasonByFieldId } =
      getRecordLevelPermissionFieldsSelectState({
        objectMetadataItem: OBJECT_METADATA_ITEM,
        roleFieldPermissions: [],
        recordLevelPermissionFieldPermissions: [
          buildFieldPermission({
            fieldMetadataId: 'city',
            canReadFieldValue: false,
          }),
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
          buildFieldPermission({
            fieldMetadataId: 'email',
            canReadFieldValue: false,
          }),
        ],
        recordLevelPermissionFieldPermissions: [],
        mode: 'read',
      });

    expect(allowedFieldIds).toEqual(['city', 'name', 'target']);
    expect(lockedReasonByFieldId.email).toBeDefined();
  });
});
