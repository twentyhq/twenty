import { getDraftDashboardFilterRulesForChart } from '@/page-layout/dashboard-filters/utils/getDraftDashboardFilterRulesForChart';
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

const getRules = ({
  widgetId = 'pipeline-chart',
  defaultValue,
  fieldMetadataItems = [closeDateField, createdAtField],
}: {
  widgetId?: string;
  defaultValue: { operand: ViewFilterOperand; value: string } | null;
  fieldMetadataItems?: (typeof closeDateField)[];
}) =>
  getDraftDashboardFilterRulesForChart({
    widgetId,
    timeZone: 'Asia/Kolkata',
    fieldMetadataItems,
    draftPageLayoutFilters: [
      {
        defaultValue,
        bindings: [
          {
            pageLayoutWidgetId: 'pipeline-chart',
            fieldMetadataId: 'close-date',
          },
          { pageLayoutWidgetId: 'team-chart', fieldMetadataId: 'created-at' },
        ],
      },
    ],
  });

describe('getDraftDashboardFilterRulesForChart', () => {
  it('filters each connected chart on its own date field', () => {
    const defaultValue = { operand: ViewFilterOperand.IS_IN_FUTURE, value: '' };

    expect(getRules({ defaultValue })).toEqual([
      {
        fieldMetadataId: 'close-date',
        operand: ViewFilterOperand.IS_IN_FUTURE,
        value: '',
      },
    ]);
    expect(getRules({ widgetId: 'team-chart', defaultValue })).toEqual([
      {
        fieldMetadataId: 'created-at',
        operand: ViewFilterOperand.IS_IN_FUTURE,
        value: '',
      },
    ]);
  });

  it('leaves a chart unfiltered when it is not connected or the filter has no default', () => {
    expect(
      getRules({
        widgetId: 'unconnected-chart',
        defaultValue: { operand: ViewFilterOperand.IS_TODAY, value: '' },
      }),
    ).toEqual([]);
    expect(getRules({ defaultValue: null })).toEqual([]);
  });

  it('leaves a chart unfiltered when its date field is deactivated', () => {
    expect(
      getRules({
        defaultValue: { operand: ViewFilterOperand.IS_TODAY, value: '' },
        fieldMetadataItems: [{ ...closeDateField, isActive: false }],
      }),
    ).toEqual([]);
  });

  it('starts a day boundary at midnight in the chart time zone for a date and time field', () => {
    expect(
      getRules({
        widgetId: 'team-chart',
        defaultValue: {
          operand: ViewFilterOperand.IS_BEFORE,
          value: '2026-12-31',
        },
      }),
    ).toEqual([
      {
        fieldMetadataId: 'created-at',
        operand: ViewFilterOperand.IS_BEFORE,
        value: '2026-12-30T18:30:00Z',
      },
    ]);
  });

  it('uses the day in the chart time zone when a time boundary filters a date field', () => {
    expect(
      getRules({
        defaultValue: {
          operand: ViewFilterOperand.IS_AFTER,
          value: '2026-12-30T20:00:00Z',
        },
      }),
    ).toEqual([
      {
        fieldMetadataId: 'close-date',
        operand: ViewFilterOperand.IS_AFTER,
        value: '2026-12-31',
      },
    ]);
  });

  it('skips a boundary that has no date yet', () => {
    expect(
      getRules({
        widgetId: 'team-chart',
        defaultValue: { operand: ViewFilterOperand.IS_AFTER, value: '' },
      }),
    ).toEqual([]);
  });
});
