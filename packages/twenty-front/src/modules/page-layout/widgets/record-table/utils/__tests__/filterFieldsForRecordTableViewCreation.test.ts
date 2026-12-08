import { filterFieldsForRecordTableViewCreation } from 'twenty-shared/utils';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

describe('filterFieldsForRecordTableViewCreation', () => {
  const objectMetadataItem = getMockObjectMetadataItemOrThrow('company');
  const labelIdentifierFieldMetadataId =
    objectMetadataItem.labelIdentifierFieldMetadataId;

  // domainName is an active, non-system field that is not the label identifier
  const nonSystemField = getMockFieldMetadataItemOrThrow({
    objectMetadataItem,
    fieldName: 'domainName',
  });
  const systemField = getMockFieldMetadataItemOrThrow({
    objectMetadataItem,
    fieldName: 'id',
  });
  const hiddenSystemField = getMockFieldMetadataItemOrThrow({
    objectMetadataItem,
    fieldName: 'position',
  });

  it('should include active non-system fields', () => {
    expect(
      filterFieldsForRecordTableViewCreation({
        field: nonSystemField,
        labelIdentifierFieldMetadataId,
      }),
    ).toBe(true);
  });

  it('should exclude inactive fields', () => {
    expect(
      filterFieldsForRecordTableViewCreation({
        field: { ...nonSystemField, isActive: false },
        labelIdentifierFieldMetadataId,
      }),
    ).toBe(false);
  });

  it('should exclude system fields that are not the label identifier', () => {
    expect(
      filterFieldsForRecordTableViewCreation({
        field: systemField,
        labelIdentifierFieldMetadataId,
      }),
    ).toBe(false);
  });

  it('should include system fields when they are the label identifier', () => {
    expect(
      filterFieldsForRecordTableViewCreation({
        field: systemField,
        labelIdentifierFieldMetadataId: systemField.id,
      }),
    ).toBe(true);
  });

  it('should include hidden system fields when they are the label identifier', () => {
    expect(
      filterFieldsForRecordTableViewCreation({
        field: hiddenSystemField,
        labelIdentifierFieldMetadataId: hiddenSystemField.id,
      }),
    ).toBe(true);
  });
});
