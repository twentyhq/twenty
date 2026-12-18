import { buildDashboardWidgetRecordFilters } from '@/page-layout/dashboard-filters/utils/buildDashboardWidgetRecordFilters';
import { FieldMetadataType, FirstDayOfTheWeek } from 'twenty-shared/types';
import { ViewFilterOperand } from '~/generated-metadata/graphql';

const closeDateField = {
  id: 'close-date',
  type: FieldMetadataType.DATE,
  isActive: true,
};

const buildRecordFilters = ({
  fieldMetadataId,
  operand,
  value,
  fieldMetadataItems = [closeDateField],
  widgetFieldMetadataItems = fieldMetadataItems,
}: {
  fieldMetadataId: string;
  operand: ViewFilterOperand;
  value: string;
  fieldMetadataItems?: (typeof closeDateField)[];
  widgetFieldMetadataItems?: (typeof closeDateField)[];
}) =>
  buildDashboardWidgetRecordFilters({
    filterValues: [
      {
        pageLayoutFilterId: 'reporting-period',
        fieldMetadataId,
        operand,
        value,
      },
    ],
    fieldMetadataItems: widgetFieldMetadataItems,
    fieldMetadataItemByIdMap: new Map(
      fieldMetadataItems.map((field) => [field.id, field]),
    ),
    timeZone: 'Asia/Kolkata',
    firstDayOfTheWeek: FirstDayOfTheWeek.MONDAY,
  });

describe('buildDashboardWidgetRecordFilters', () => {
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

  it('should leave the chart unfiltered when its bound field is on another object', () => {
    expect(
      buildRecordFilters({
        fieldMetadataId: 'close-date',
        operand: ViewFilterOperand.IS_TODAY,
        value: '',
        widgetFieldMetadataItems: [],
      }),
    ).toEqual([]);
  });
});
