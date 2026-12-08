import { buildDashboardChartRecordFilters } from '@/page-layout/dashboard-filters/utils/buildDashboardChartRecordFilters';
import { FieldMetadataType } from 'twenty-shared/types';
import { ViewFilterOperand } from '~/generated-metadata/graphql';

const closeDateField = {
  id: 'close-date',
  type: FieldMetadataType.DATE,
  isActive: true,
};
const createdAtField = {
  id: 'created-at',
  type: FieldMetadataType.DATE_TIME,
  isActive: true,
};

const buildRecordFilters = ({
  fieldMetadataId,
  operand,
  value,
  fieldMetadataItems = [closeDateField, createdAtField],
}: {
  fieldMetadataId: string;
  operand: ViewFilterOperand;
  value: string;
  fieldMetadataItems?: (typeof closeDateField)[];
}) =>
  buildDashboardChartRecordFilters({
    filterValues: [
      {
        pageLayoutFilterId: 'reporting-period',
        fieldMetadataId,
        operand,
        value,
      },
    ],
    fieldMetadataItems,
    timeZone: 'Asia/Kolkata',
  });

describe('buildDashboardChartRecordFilters', () => {
  it('should filter the chart on the date field its dashboard filter is bound to', () => {
    expect(
      buildRecordFilters({
        fieldMetadataId: 'close-date',
        operand: ViewFilterOperand.IS_IN_FUTURE,
        value: '',
      }),
    ).toEqual([
      {
        fieldMetadataId: 'close-date',
        operand: ViewFilterOperand.IS_IN_FUTURE,
        value: '',
      },
    ]);
  });

  it('should leave the chart unfiltered when it has no dashboard filter value', () => {
    expect(
      buildDashboardChartRecordFilters({
        filterValues: [],
        fieldMetadataItems: [closeDateField],
        timeZone: 'Asia/Kolkata',
      }),
    ).toEqual([]);
  });

  it('should leave the chart unfiltered when its date field is deactivated', () => {
    expect(
      buildRecordFilters({
        fieldMetadataId: 'close-date',
        operand: ViewFilterOperand.IS_TODAY,
        value: '',
        fieldMetadataItems: [{ ...closeDateField, isActive: false }],
      }),
    ).toEqual([]);
  });

  it('should start a day boundary at midnight in the viewer time zone for a date and time field', () => {
    expect(
      buildRecordFilters({
        fieldMetadataId: 'created-at',
        operand: ViewFilterOperand.IS_BEFORE,
        value: '2026-12-31',
      }),
    ).toEqual([
      {
        fieldMetadataId: 'created-at',
        operand: ViewFilterOperand.IS_BEFORE,
        value: '2026-12-30T18:30:00Z',
      },
    ]);
  });
});
