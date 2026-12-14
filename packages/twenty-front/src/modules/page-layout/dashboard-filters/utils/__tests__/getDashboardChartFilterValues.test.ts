import { getDashboardChartFilterValues } from '@/page-layout/dashboard-filters/utils/getDashboardChartFilterValues';
import {
  PageLayoutFilterType,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';

const IS_TODAY = { operand: ViewFilterOperand.IS_TODAY, value: '' };

const buildFilter = ({
  id,
  pageLayoutWidgetId,
  defaultValue = IS_TODAY,
  type = PageLayoutFilterType.DATE,
}: {
  id: string;
  pageLayoutWidgetId: string;
  defaultValue?: typeof IS_TODAY | null;
  type?: PageLayoutFilterType;
}) => ({
  id,
  type,
  bindings: [
    {
      id: `${id}-binding`,
      pageLayoutWidgetId,
      fieldMetadataId: 'close-date',
    },
  ],
  defaultValue,
});

describe('getDashboardChartFilterValues', () => {
  it('should use the default value of each filter bound to the chart', () => {
    expect(
      getDashboardChartFilterValues({
        widgetId: 'bar-chart',
        filters: [
          buildFilter({
            id: 'reporting-period',
            pageLayoutWidgetId: 'bar-chart',
          }),
          buildFilter({ id: 'other-chart', pageLayoutWidgetId: 'line-chart' }),
          buildFilter({
            id: 'no-default',
            pageLayoutWidgetId: 'bar-chart',
            defaultValue: null,
          }),
          buildFilter({
            id: 'relation-not-shown-yet',
            pageLayoutWidgetId: 'bar-chart',
            type: PageLayoutFilterType.RELATION,
          }),
        ],
      }),
    ).toEqual([
      {
        pageLayoutFilterId: 'reporting-period',
        fieldMetadataId: 'close-date',
        ...IS_TODAY,
      },
    ]);
  });
});
