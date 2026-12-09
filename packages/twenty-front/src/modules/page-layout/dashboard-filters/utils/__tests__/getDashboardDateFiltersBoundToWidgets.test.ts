import { getDashboardDateFiltersBoundToWidgets } from '@/page-layout/dashboard-filters/utils/getDashboardDateFiltersBoundToWidgets';
import { PageLayoutFilterType } from '~/generated-metadata/graphql';

const makeFilter = ({
  id,
  position,
  widgetId,
}: {
  id: string;
  position: number;
  widgetId: string;
}) => ({
  id,
  type: PageLayoutFilterType.DATE,
  position,
  bindings: [
    {
      id: `${id}-binding`,
      pageLayoutWidgetId: widgetId,
      fieldMetadataId: 'close-date-field',
    },
  ],
});

describe('getDashboardDateFiltersBoundToWidgets', () => {
  it('keeps the date filters bound to the given widgets, by position', () => {
    const filters = [
      makeFilter({ id: 'quarter', position: 1, widgetId: 'pipeline-chart' }),
      makeFilter({ id: 'team-period', position: 0, widgetId: 'team-chart' }),
      makeFilter({ id: 'period', position: 0, widgetId: 'revenue-chart' }),
    ];

    expect(
      getDashboardDateFiltersBoundToWidgets({
        filters,
        widgets: [{ id: 'pipeline-chart' }, { id: 'revenue-chart' }],
      }).map(({ id }) => id),
    ).toEqual(['period', 'quarter']);
  });
});
