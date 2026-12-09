import { getPageLayoutFiltersWithChartBinding } from '@/side-panel/pages/page-layout/utils/getPageLayoutFiltersWithChartBinding';
import {
  type PageLayoutFilter,
  PageLayoutFilterType,
} from '~/generated-metadata/graphql';

const makeDateFilter = ({
  id,
  position,
  widgetIds,
}: {
  id: string;
  position: number;
  widgetIds: string[];
}): PageLayoutFilter => ({
  id,
  type: PageLayoutFilterType.DATE,
  label: id,
  position,
  bindings: widgetIds.map((widgetId) => ({
    id: `${id}-${widgetId}`,
    pageLayoutWidgetId: widgetId,
    fieldMetadataId: 'close-date',
  })),
});

const filters = [
  makeDateFilter({
    id: 'quarter',
    position: 0,
    widgetIds: ['pipeline-chart', 'revenue-chart'],
  }),
  makeDateFilter({ id: 'period', position: 3, widgetIds: ['revenue-chart'] }),
];

const getBindings = (pageLayoutFilters: PageLayoutFilter[]) =>
  pageLayoutFilters.map(({ id, bindings }) => [
    id,
    bindings.map(
      ({ pageLayoutWidgetId, fieldMetadataId }) =>
        `${pageLayoutWidgetId}:${fieldMetadataId}`,
    ),
  ]);

describe('getPageLayoutFiltersWithChartBinding', () => {
  it('changes the field of the chart binding and keeps the binding id', () => {
    const result = getPageLayoutFiltersWithChartBinding({
      filters,
      filterId: 'quarter',
      widgetId: 'pipeline-chart',
      fieldMetadataId: 'created-at',
    });

    expect(getBindings(result)).toEqual([
      ['quarter', ['pipeline-chart:created-at', 'revenue-chart:close-date']],
      ['period', ['revenue-chart:close-date']],
    ]);
    expect(result[0].bindings[0].id).toBe('quarter-pipeline-chart');
  });

  it('keeps the filter after its last chart is disconnected', () => {
    const result = getPageLayoutFiltersWithChartBinding({
      filters,
      filterId: 'period',
      widgetId: 'revenue-chart',
      fieldMetadataId: null,
    });

    expect(getBindings(result)).toEqual([
      ['quarter', ['pipeline-chart:close-date', 'revenue-chart:close-date']],
      ['period', []],
    ]);
  });
});
