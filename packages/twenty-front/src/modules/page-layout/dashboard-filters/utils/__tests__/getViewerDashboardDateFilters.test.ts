import { getViewerDashboardDateFilters } from '@/page-layout/dashboard-filters/utils/getViewerDashboardDateFilters';
import {
  PageLayoutFilterType,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';

const buildFilter = ({ id, position }: { id: string; position: number }) => ({
  id,
  label: id,
  icon: null,
  type: PageLayoutFilterType.DATE,
  position,
  bindings: [
    {
      id: `${id}-binding`,
      pageLayoutWidgetId: 'bar-chart',
      fieldMetadataId: 'close-date',
    },
  ],
  defaultValue: { operand: ViewFilterOperand.IS_TODAY, value: '' },
});

describe('getViewerDashboardDateFilters', () => {
  it('should sort filters by position and use their default values', () => {
    expect(
      getViewerDashboardDateFilters({
        filters: [
          buildFilter({ id: 'second', position: 1 }),
          buildFilter({ id: 'first', position: 0 }),
        ],
        overrides: {},
      }),
    ).toEqual([
      {
        id: 'first',
        label: 'first',
        icon: null,
        bindings: [
          { pageLayoutWidgetId: 'bar-chart', fieldMetadataId: 'close-date' },
        ],
        value: { operand: ViewFilterOperand.IS_TODAY, value: '' },
      },
      {
        id: 'second',
        label: 'second',
        icon: null,
        bindings: [
          { pageLayoutWidgetId: 'bar-chart', fieldMetadataId: 'close-date' },
        ],
        value: { operand: ViewFilterOperand.IS_TODAY, value: '' },
      },
    ]);
  });

  it("should prefer the viewer's value, including a cleared one, over the default", () => {
    const viewerDateFilters = getViewerDashboardDateFilters({
      filters: [
        buildFilter({ id: 'changed', position: 0 }),
        buildFilter({ id: 'cleared', position: 1 }),
      ],
      overrides: {
        changed: { operand: ViewFilterOperand.IS_IN_PAST, value: '' },
        cleared: null,
      },
    });

    expect(viewerDateFilters.map(({ value }) => value)).toEqual([
      { operand: ViewFilterOperand.IS_IN_PAST, value: '' },
      null,
    ]);
  });
});
