import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { getRemovedSelectOptions } from '@/settings/data-model/fields/forms/select/utils/getRemovedSelectOptions';

const RETAIL_OPTION: FieldMetadataItemOption = {
  id: 'retail-id',
  label: 'Retail',
  value: 'RETAIL',
  position: 0,
  color: 'blue',
};

const WHOLESALE_OPTION: FieldMetadataItemOption = {
  id: 'wholesale-id',
  label: 'Wholesale',
  value: 'WHOLESALE',
  position: 1,
  color: 'green',
};

describe('getRemovedSelectOptions', () => {
  it('should return options missing from the next options', () => {
    expect(
      getRemovedSelectOptions({
        initialOptions: [RETAIL_OPTION, WHOLESALE_OPTION],
        nextOptions: [RETAIL_OPTION],
      }),
    ).toEqual([WHOLESALE_OPTION]);
  });

  it('should not treat an option with a changed value as removed', () => {
    expect(
      getRemovedSelectOptions({
        initialOptions: [RETAIL_OPTION, WHOLESALE_OPTION],
        nextOptions: [
          RETAIL_OPTION,
          { ...WHOLESALE_OPTION, label: 'Bulk', value: 'BULK' },
        ],
      }),
    ).toEqual([]);
  });

  it('should not treat an option replaced by one with the same value as removed', () => {
    expect(
      getRemovedSelectOptions({
        initialOptions: [RETAIL_OPTION, WHOLESALE_OPTION],
        nextOptions: [
          RETAIL_OPTION,
          { ...WHOLESALE_OPTION, id: 'new-wholesale-id' },
        ],
      }),
    ).toEqual([]);
  });

  it('should treat a deactivated option as kept', () => {
    expect(
      getRemovedSelectOptions({
        initialOptions: [RETAIL_OPTION, WHOLESALE_OPTION],
        nextOptions: [RETAIL_OPTION, { ...WHOLESALE_OPTION, isActive: false }],
      }),
    ).toEqual([]);
  });
});
