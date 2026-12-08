import { getViewerDashboardDateFilters } from '@/page-layout/dashboard-filters/utils/getViewerDashboardDateFilters';
import {
  PageLayoutFilterType,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';

const defaultValue = { operand: ViewFilterOperand.IS, value: '2026-12-04' };
const reportingPeriod = {
  id: 'reporting-period',
  type: PageLayoutFilterType.DATE,
  label: 'Reporting period',
  icon: null,
  position: 1,
  defaultValue,
  bindings: [
    {
      id: 'binding',
      pageLayoutWidgetId: 'pipeline-chart',
      fieldMetadataId: 'close-date',
    },
  ],
};
const createdDuring = {
  id: 'created-during',
  type: PageLayoutFilterType.DATE,
  label: 'Created during',
  icon: 'IconCalendar',
  position: 0,
  defaultValue: null,
  bindings: [],
};

describe('getViewerDashboardDateFilters', () => {
  it('should order filters by position and start from their saved default', () => {
    expect(
      getViewerDashboardDateFilters({
        filters: [reportingPeriod, createdDuring],
        overrides: {},
      }),
    ).toEqual([
      {
        id: 'created-during',
        label: 'Created during',
        icon: 'IconCalendar',
        bindings: [],
        value: null,
      },
      {
        id: 'reporting-period',
        label: 'Reporting period',
        icon: null,
        bindings: [
          {
            pageLayoutWidgetId: 'pipeline-chart',
            fieldMetadataId: 'close-date',
          },
        ],
        value: defaultValue,
      },
    ]);
  });

  it('should show the value the viewer picked instead of the default', () => {
    const override = { operand: ViewFilterOperand.IS_IN_PAST, value: '' };

    expect(
      getViewerDashboardDateFilters({
        filters: [reportingPeriod],
        overrides: { 'reporting-period': override },
      })[0].value,
    ).toEqual(override);
  });

  it('should show no value when the viewer cleared the default', () => {
    expect(
      getViewerDashboardDateFilters({
        filters: [reportingPeriod],
        overrides: { 'reporting-period': null },
      })[0].value,
    ).toBeNull();
  });
});
