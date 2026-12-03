import { ViewFilterOperand } from 'twenty-shared/types';

import { isWidgetCurrentRecordFilter } from 'src/engine/metadata-modules/page-layout/tools/utils/is-widget-current-record-filter.util';

const currentRecord = { isCurrentRecordSelected: true, selectedRecordIds: [] };
const filter = {
  deletedAt: null,
  fieldMetadataId: 'company',
  relationTargetFieldMetadataId: null,
  operand: ViewFilterOperand.IS,
  value: currentRecord,
  viewFilterGroupId: null,
};

describe('isWidgetCurrentRecordFilter', () => {
  it('recognizes a junction scoped back to the source record', () => {
    expect(
      isWidgetCurrentRecordFilter({
        filter: {
          ...filter,
          fieldMetadataId: 'junction',
          relationTargetFieldMetadataId: 'company',
        },
        inverseFieldMetadataId: 'company',
      }),
    ).toBe(true);
  });

  it.each([
    { operand: ViewFilterOperand.IS_NOT },
    { viewFilterGroupId: 'optional-group' },
    { fieldMetadataId: 'another-relation' },
    { relationTargetFieldMetadataId: 'different-source' },
    { deletedAt: '2026-01-01T00:00:00.000Z' },
    { value: { ...currentRecord, selectedRecordIds: ['another-record'] } },
    { value: { ...currentRecord, isCurrentWorkspaceMemberSelected: true } },
  ])('rejects a filter that can match other records (%j)', (change) => {
    expect(
      isWidgetCurrentRecordFilter({
        filter: { ...filter, ...change },
        inverseFieldMetadataId: 'company',
      }),
    ).toBe(false);
  });
});
