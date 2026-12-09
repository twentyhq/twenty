import { shouldDashboardDateFilterUseTime } from '@/page-layout/dashboard-filters/utils/shouldDashboardDateFilterUseTime';
import { FieldMetadataType } from 'twenty-shared/types';
import { ViewFilterOperand } from '~/generated-metadata/graphql';

const fieldMetadataItemByIdMap = new Map([
  ['close-date', { type: FieldMetadataType.DATE }],
  ['created-at', { type: FieldMetadataType.DATE_TIME }],
]);
const closeDateBinding = { fieldMetadataId: 'close-date' };
const createdAtBinding = { fieldMetadataId: 'created-at' };

describe('shouldDashboardDateFilterUseTime', () => {
  it('should use a time for before and after when a chart is bound on a date and time field', () => {
    expect(
      shouldDashboardDateFilterUseTime({
        filterValue: { operand: ViewFilterOperand.IS_AFTER, value: '' },
        bindings: [closeDateBinding, createdAtBinding],
        fieldMetadataItemByIdMap,
      }),
    ).toBe(true);
  });

  it('should use a time when the current value already holds one', () => {
    expect(
      shouldDashboardDateFilterUseTime({
        filterValue: {
          operand: ViewFilterOperand.IS_BEFORE,
          value: '2026-12-30T18:30:00Z',
        },
        bindings: [closeDateBinding],
        fieldMetadataItemByIdMap,
      }),
    ).toBe(true);
  });

  it('should use a day when every chart is bound on a date field', () => {
    expect(
      shouldDashboardDateFilterUseTime({
        filterValue: {
          operand: ViewFilterOperand.IS_BEFORE,
          value: '2026-12-31',
        },
        bindings: [closeDateBinding],
        fieldMetadataItemByIdMap,
      }),
    ).toBe(false);
  });

  it('should use a day for operands other than before and after', () => {
    expect(
      shouldDashboardDateFilterUseTime({
        filterValue: { operand: ViewFilterOperand.IS, value: '' },
        bindings: [createdAtBinding],
        fieldMetadataItemByIdMap,
      }),
    ).toBe(false);
  });
});
