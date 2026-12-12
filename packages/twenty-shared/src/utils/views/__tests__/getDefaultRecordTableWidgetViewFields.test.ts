import { FieldMetadataType, RelationType } from '@/types';
import { getDefaultRecordTableWidgetViewFields } from '@/utils/views/getDefaultRecordTableWidgetViewFields';

const buildField = ({
  id,
  type = FieldMetadataType.TEXT,
  isActive = true,
  isSystem = false,
  relationType,
}: {
  id: string;
  type?: FieldMetadataType;
  isActive?: boolean;
  isSystem?: boolean;
  relationType?: RelationType;
}) => ({
  id,
  type,
  isActive,
  isSystem,
  settings: { relationType },
});

describe('getDefaultRecordTableWidgetViewFields', () => {
  it('orders the label identifier, plain fields, many-to-one then one-to-many relations', () => {
    const viewFields = getDefaultRecordTableWidgetViewFields({
      fields: [
        buildField({
          id: 'opportunities',
          type: FieldMetadataType.RELATION,
          relationType: RelationType.ONE_TO_MANY,
        }),
        buildField({
          id: 'company',
          type: FieldMetadataType.RELATION,
          relationType: RelationType.MANY_TO_ONE,
        }),
        buildField({ id: 'city' }),
        buildField({ id: 'name', isSystem: true }),
        buildField({ id: 'email' }),
      ],
      labelIdentifierFieldMetadataId: 'name',
    });

    expect(viewFields.map(({ fieldMetadataId }) => fieldMetadataId)).toEqual([
      'name',
      'city',
      'email',
      'company',
      'opportunities',
    ]);
    expect(viewFields.map(({ position }) => position)).toEqual([0, 1, 2, 3, 4]);
  });

  it('skips inactive and system fields', () => {
    const viewFields = getDefaultRecordTableWidgetViewFields({
      fields: [
        buildField({ id: 'name' }),
        buildField({ id: 'archived', isActive: false }),
        buildField({ id: 'createdBy', isSystem: true }),
      ],
      labelIdentifierFieldMetadataId: 'name',
    });

    expect(viewFields.map(({ fieldMetadataId }) => fieldMetadataId)).toEqual([
      'name',
    ]);
  });

  it('shows only the first six fields', () => {
    const viewFields = getDefaultRecordTableWidgetViewFields({
      fields: Array.from({ length: 8 }, (_, index) =>
        buildField({ id: `field-${index}` }),
      ),
      labelIdentifierFieldMetadataId: null,
    });

    expect(viewFields.map(({ isVisible }) => isVisible)).toEqual([
      true,
      true,
      true,
      true,
      true,
      true,
      false,
      false,
    ]);
  });
});
