import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { hasRestrictableFields } from '@/settings/roles/role-permissions/field-permissions/utils/hasRestrictableFields';
import { FieldMetadataType } from 'twenty-shared/types';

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

describe('hasRestrictableFields', () => {
  it('lets read-only fields be hidden but not made read-only', () => {
    const objectMetadataItem = {
      labelIdentifierFieldMetadataId: 'handle',
      fields: [
        buildField({ id: 'handle', isUIEditable: false }),
        buildField({ id: 'createdBy', isUIEditable: false }),
      ],
    };

    expect(hasRestrictableFields({ objectMetadataItem, mode: 'read' })).toBe(
      true,
    );
    expect(hasRestrictableFields({ objectMetadataItem, mode: 'update' })).toBe(
      false,
    );
  });

  it('never counts the label identifier as hideable', () => {
    const objectMetadataItem = {
      labelIdentifierFieldMetadataId: 'name',
      fields: [buildField({ id: 'name' })],
    };

    expect(hasRestrictableFields({ objectMetadataItem, mode: 'read' })).toBe(
      false,
    );
    expect(hasRestrictableFields({ objectMetadataItem, mode: 'update' })).toBe(
      true,
    );
  });
});
