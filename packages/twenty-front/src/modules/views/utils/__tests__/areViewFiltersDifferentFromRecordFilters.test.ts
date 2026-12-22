import { ViewFilterOperand } from 'twenty-shared/types';

import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { areViewFiltersDifferentFromRecordFilters } from '@/views/utils/areViewFiltersDifferentFromRecordFilters';
import { mapRecordFiltersToViewFilters } from '@/views/utils/mapRecordFiltersToViewFilters';

const TITLE_FILTER: RecordFilter = {
  id: 'title-filter',
  fieldMetadataId: 'title-field',
  type: 'TEXT',
  label: 'Title',
  operand: ViewFilterOperand.CONTAINS,
  value: 'acme',
  displayValue: 'acme',
};

const EMPTY_TITLE_FILTER: RecordFilter = {
  ...TITLE_FILTER,
  value: '',
  displayValue: '',
};

describe('areViewFiltersDifferentFromRecordFilters', () => {
  it('ignores a filter chip that has no value yet', () => {
    expect(
      areViewFiltersDifferentFromRecordFilters({
        viewFilters: [],
        recordFilters: [EMPTY_TITLE_FILTER],
      }),
    ).toBe(false);
  });

  it('sees a saved filter as removed once its value is cleared', () => {
    expect(
      areViewFiltersDifferentFromRecordFilters({
        viewFilters: mapRecordFiltersToViewFilters([TITLE_FILTER]),
        recordFilters: [EMPTY_TITLE_FILTER],
      }),
    ).toBe(true);
  });

  it('keeps a filter whose condition needs no value', () => {
    expect(
      areViewFiltersDifferentFromRecordFilters({
        viewFilters: [],
        recordFilters: [
          { ...EMPTY_TITLE_FILTER, operand: ViewFilterOperand.IS_EMPTY },
        ],
      }),
    ).toBe(true);
  });

  it('keeps an empty row of an advanced filter', () => {
    expect(
      areViewFiltersDifferentFromRecordFilters({
        viewFilters: [],
        recordFilters: [
          { ...EMPTY_TITLE_FILTER, recordFilterGroupId: 'group' },
        ],
      }),
    ).toBe(true);
  });
});
