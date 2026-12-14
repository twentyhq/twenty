import { convertDashboardDateFilterToRecordFilter } from '@/page-layout/dashboard-filters/utils/convertDashboardDateFilterToRecordFilter';
import { ViewFilterOperand } from '~/generated-metadata/graphql';

const makeDateFilter = (
  defaultValue: { operand: ViewFilterOperand; value: string } | null,
) => ({
  id: 'reporting-period',
  label: 'Reporting period',
  defaultValue,
  bindings: [
    {
      id: 'reporting-period-binding',
      pageLayoutWidgetId: 'pipeline-chart',
      fieldMetadataId: 'close-date-field',
    },
  ],
});

describe('convertDashboardDateFilterToRecordFilter', () => {
  it('reads a plain date value as a date filter', () => {
    expect(
      convertDashboardDateFilterToRecordFilter(
        makeDateFilter({ operand: ViewFilterOperand.IS, value: '2026-12-04' }),
      ),
    ).toEqual({
      id: 'reporting-period',
      fieldMetadataId: 'close-date-field',
      label: 'Reporting period',
      operand: ViewFilterOperand.IS,
      value: '2026-12-04',
      displayValue: '2026-12-04',
      type: 'DATE',
    });
  });

  it('reads an instant value as a date-time filter', () => {
    expect(
      convertDashboardDateFilterToRecordFilter(
        makeDateFilter({
          operand: ViewFilterOperand.IS_AFTER,
          value: '2026-12-04T09:30:00Z',
        }),
      )?.type,
    ).toBe('DATE_TIME');
  });

  it('returns undefined for a date operand without a date', () => {
    expect(
      convertDashboardDateFilterToRecordFilter(
        makeDateFilter({ operand: ViewFilterOperand.IS, value: '' }),
      ),
    ).toBeUndefined();
  });

  it('returns undefined without a default value', () => {
    expect(
      convertDashboardDateFilterToRecordFilter(makeDateFilter(null)),
    ).toBeUndefined();
  });
});
