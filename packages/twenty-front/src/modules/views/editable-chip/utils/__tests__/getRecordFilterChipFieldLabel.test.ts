import { getRecordFilterChipFieldLabel } from '@/views/editable-chip/utils/getRecordFilterChipFieldLabel';
import { FieldMetadataType } from '~/generated-metadata/graphql';

describe('getRecordFilterChipFieldLabel', () => {
  it('should name the sub-field a filter is on', () => {
    expect(
      getRecordFilterChipFieldLabel({
        recordFilter: { label: 'Address', subFieldName: 'addressCountry' },
        fieldType: FieldMetadataType.ADDRESS,
      }),
    ).toBe('Address / Country');
  });

  it('should not repeat the default sub-field', () => {
    expect(
      getRecordFilterChipFieldLabel({
        recordFilter: { label: 'Amount', subFieldName: 'amountMicros' },
        fieldType: FieldMetadataType.CURRENCY,
      }),
    ).toBe('Amount');
  });

  it('should use the field label alone without a sub-field', () => {
    expect(
      getRecordFilterChipFieldLabel({
        recordFilter: { label: 'Name' },
        fieldType: FieldMetadataType.TEXT,
      }),
    ).toBe('Name');
  });
});
