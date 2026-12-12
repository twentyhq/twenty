import { getDashboardFiltersBoundToWidgets } from '@/page-layout/dashboard-filters/utils/getDashboardFiltersBoundToWidgets';
import { PageLayoutFilterType } from '~/generated-metadata/graphql';

const makeFilter = ({
  id,
  position,
  widgetId,
  type = PageLayoutFilterType.DATE,
}: {
  id: string;
  position: number;
  widgetId: string;
  type?: PageLayoutFilterType;
}) => ({
  id,
  type,
  position,
  bindings: [
    {
      id: `${id}-binding`,
      pageLayoutWidgetId: widgetId,
      fieldMetadataId: 'close-date-field',
    },
  ],
});

describe('getDashboardFiltersBoundToWidgets', () => {
  it('keeps the filters bound to the given widgets, by position', () => {
    const filters = [
      makeFilter({ id: 'quarter', position: 1, widgetId: 'pipeline-chart' }),
      makeFilter({ id: 'team-period', position: 0, widgetId: 'team-chart' }),
      makeFilter({ id: 'period', position: 0, widgetId: 'revenue-chart' }),
      makeFilter({
        id: 'stage',
        position: 2,
        widgetId: 'pipeline-chart',
        type: PageLayoutFilterType.SELECT,
      }),
    ];

    expect(
      getDashboardFiltersBoundToWidgets({
        filters,
        widgets: [{ id: 'pipeline-chart' }, { id: 'revenue-chart' }],
      }).map(({ id }) => id),
    ).toEqual(['period', 'quarter', 'stage']);
  });
});
