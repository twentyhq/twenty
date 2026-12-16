import { getTimelineSelectOptionsWithRemovedValues } from '@/activities/timeline-activities/utils/getTimelineSelectOptionsWithRemovedValues';
import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';

const RETAIL_OPTION: FieldMetadataItemOption = {
  id: 'retail-id',
  label: 'Retail',
  value: 'RETAIL',
  position: 0,
  color: 'blue',
};

describe('getTimelineSelectOptionsWithRemovedValues', () => {
  it('should keep options unchanged when the value still exists', () => {
    const options = [RETAIL_OPTION];

    expect(
      getTimelineSelectOptionsWithRemovedValues({
        options,
        diffValue: 'RETAIL',
      }),
    ).toBe(options);
  });

  it('should add a fallback option for a removed select value', () => {
    const result = getTimelineSelectOptionsWithRemovedValues({
      options: [RETAIL_OPTION],
      diffValue: 'WHOLESALE',
    });

    expect(result).toEqual([
      RETAIL_OPTION,
      expect.objectContaining({ value: 'WHOLESALE', label: 'WHOLESALE' }),
    ]);
  });

  it('should add fallback options for removed multi-select values only once', () => {
    const result = getTimelineSelectOptionsWithRemovedValues({
      options: [RETAIL_OPTION],
      diffValue: ['RETAIL', 'WHOLESALE', 'WHOLESALE', 'ONLINE'],
    });

    expect(result.map((option) => option.value)).toEqual([
      'RETAIL',
      'WHOLESALE',
      'ONLINE',
    ]);
  });

  it('should ignore empty and non-string values', () => {
    const options = [RETAIL_OPTION];

    expect(
      getTimelineSelectOptionsWithRemovedValues({
        options,
        diffValue: [null, '', 42],
      }),
    ).toBe(options);
  });
});
