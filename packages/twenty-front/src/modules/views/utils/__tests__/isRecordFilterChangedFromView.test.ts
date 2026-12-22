import { ViewFilterOperand } from 'twenty-shared/types';

import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { type ViewFilter } from '@/views/types/ViewFilter';
import { isRecordFilterChangedFromView } from '@/views/utils/isRecordFilterChangedFromView';

const VIEW_FILTER: ViewFilter = {
  id: 'filter',
  fieldMetadataId: 'field',
  operand: ViewFilterOperand.CONTAINS,
  value: 'acme',
};

const RECORD_FILTER: RecordFilter = {
  id: 'filter',
  fieldMetadataId: 'field',
  operand: ViewFilterOperand.CONTAINS,
  value: 'acme',
  displayValue: 'acme',
  type: 'TEXT',
  label: 'Name',
};

describe('isRecordFilterChangedFromView', () => {
  it('ignores a filter saved in the view', () => {
    expect(
      isRecordFilterChangedFromView({
        recordFilter: RECORD_FILTER,
        viewFilters: [VIEW_FILTER],
      }),
    ).toBe(false);
  });

  it.each<{ title: string; change: Partial<RecordFilter> }>([
    { title: 'an added filter', change: { id: 'other-filter' } },
    { title: 'another value', change: { value: 'twenty' } },
    {
      title: 'another condition',
      change: { operand: ViewFilterOperand.DOES_NOT_CONTAIN },
    },
    { title: 'another field', change: { fieldMetadataId: 'other-field' } },
  ])('detects $title', ({ change }) => {
    expect(
      isRecordFilterChangedFromView({
        recordFilter: { ...RECORD_FILTER, ...change },
        viewFilters: [VIEW_FILTER],
      }),
    ).toBe(true);
  });

  it('ignores the other filters of the view', () => {
    expect(
      isRecordFilterChangedFromView({
        recordFilter: RECORD_FILTER,
        viewFilters: [VIEW_FILTER, { ...VIEW_FILTER, id: 'removed-filter' }],
      }),
    ).toBe(false);
  });
});
