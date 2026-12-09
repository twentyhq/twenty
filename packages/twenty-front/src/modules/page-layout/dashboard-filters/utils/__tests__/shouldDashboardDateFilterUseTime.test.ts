import { shouldDashboardDateFilterUseTime } from '@/page-layout/dashboard-filters/utils/shouldDashboardDateFilterUseTime';
import { FieldMetadataType } from 'twenty-shared/types';
import { ViewFilterOperand } from '~/generated-metadata/graphql';

const objectMetadataItems = [
  {
    fields: [
      { id: 'close-date', type: FieldMetadataType.DATE },
      { id: 'created-at', type: FieldMetadataType.DATE_TIME },
    ],
  },
];
const closeDateBinding = {
  id: 'close-date-binding',
  pageLayoutWidgetId: 'pipeline-chart',
  fieldMetadataId: 'close-date',
};
const createdAtBinding = {
  id: 'created-at-binding',
  pageLayoutWidgetId: 'team-chart',
  fieldMetadataId: 'created-at',
};

describe('shouldDashboardDateFilterUseTime', () => {
  it('should use a time for before and after when a chart is bound on a date and time field', () => {
    expect(
      shouldDashboardDateFilterUseTime({
        operand: ViewFilterOperand.IS_AFTER,
        dateFilter: {
          bindings: [closeDateBinding, createdAtBinding],
          defaultValue: null,
        },
        objectMetadataItems,
      }),
    ).toBe(true);
  });

  it('should use a time when the current value already holds one', () => {
    expect(
      shouldDashboardDateFilterUseTime({
        operand: ViewFilterOperand.IS_BEFORE,
        dateFilter: {
          bindings: [closeDateBinding],
          defaultValue: {
            operand: ViewFilterOperand.IS_BEFORE,
            value: '2026-12-30T18:30:00Z',
          },
        },
        objectMetadataItems,
      }),
    ).toBe(true);
  });

  it('should use a day when every chart is bound on a date field', () => {
    expect(
      shouldDashboardDateFilterUseTime({
        operand: ViewFilterOperand.IS_BEFORE,
        dateFilter: {
          bindings: [closeDateBinding],
          defaultValue: {
            operand: ViewFilterOperand.IS_BEFORE,
            value: '2026-12-31',
          },
        },
        objectMetadataItems,
      }),
    ).toBe(false);
  });

  it('should use a day for operands other than before and after', () => {
    expect(
      shouldDashboardDateFilterUseTime({
        operand: ViewFilterOperand.IS,
        dateFilter: { bindings: [createdAtBinding], defaultValue: null },
        objectMetadataItems,
      }),
    ).toBe(false);
  });
});
