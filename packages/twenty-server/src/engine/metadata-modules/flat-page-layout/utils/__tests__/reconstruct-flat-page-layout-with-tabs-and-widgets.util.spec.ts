import { type FlatPageLayoutTabMaps } from 'src/engine/metadata-modules/flat-page-layout-tab/types/flat-page-layout-tab-maps.type';
import { type FlatPageLayoutWidgetMaps } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget-maps.type';
import { type FlatPageLayout } from 'src/engine/metadata-modules/flat-page-layout/types/flat-page-layout.type';
import {
  reconstructFlatPageLayoutWithTabsAndWidgets,
  reconstructFlatPageLayoutsWithTabsAndWidgets,
} from 'src/engine/metadata-modules/flat-page-layout/utils/reconstruct-flat-page-layout-with-tabs-and-widgets.util';

const DELETED_AT = '2026-01-01T00:00:00.000Z';

const buildFlatMaps = <TMaps>(
  entities: ({ id: string } & Record<string, unknown>)[],
) =>
  ({
    byUniversalIdentifier: Object.fromEntries(
      entities.map((entity) => [entity.id, entity]),
    ),
  }) as unknown as TMaps;

const layouts = [
  { id: 'layout-1' },
  { id: 'layout-2' },
  { id: 'layout-empty' },
] as FlatPageLayout[];

const flatPageLayoutTabMaps = buildFlatMaps<FlatPageLayoutTabMaps>([
  { id: 'tab-last', pageLayoutId: 'layout-1', position: 2 },
  { id: 'tab-first', pageLayoutId: 'layout-1', position: 1 },
  { id: 'tab-deleted', pageLayoutId: 'layout-1', deletedAt: DELETED_AT },
  { id: 'tab-other', pageLayoutId: 'layout-2', position: 0 },
]);

const flatPageLayoutWidgetMaps = buildFlatMaps<FlatPageLayoutWidgetMaps>([
  { id: 'widget-b', pageLayoutTabId: 'tab-first' },
  { id: 'widget-a', pageLayoutTabId: 'tab-first' },
  { id: 'widget-deleted', pageLayoutTabId: 'tab-first', deletedAt: DELETED_AT },
  {
    id: 'widget-moved',
    pageLayoutTabId: 'tab-first',
    applicationUniversalIdentifier: 'app',
    overrides: { app: { pageLayoutTabId: 'tab-other' } },
  },
]);

const toIds = (
  layout: ReturnType<typeof reconstructFlatPageLayoutWithTabsAndWidgets>,
) => ({
  id: layout.id,
  tabs: layout.tabs.map(({ id, widgetIds }) => ({ id, widgetIds })),
});

describe('reconstructFlatPageLayoutsWithTabsAndWidgets', () => {
  it('should attach active tabs and widgets to each layout, honoring overrides and order', () => {
    const result = reconstructFlatPageLayoutsWithTabsAndWidgets({
      layouts,
      flatPageLayoutTabMaps,
      flatPageLayoutWidgetMaps,
    });

    expect(result.map(toIds)).toEqual([
      {
        id: 'layout-1',
        tabs: [
          { id: 'tab-first', widgetIds: ['widget-b', 'widget-a'] },
          { id: 'tab-last', widgetIds: [] },
        ],
      },
      {
        id: 'layout-2',
        tabs: [{ id: 'tab-other', widgetIds: ['widget-moved'] }],
      },
      { id: 'layout-empty', tabs: [] },
    ]);
  });

  it('should return the same result for a single layout', () => {
    const maps = { flatPageLayoutTabMaps, flatPageLayoutWidgetMaps };

    expect(
      reconstructFlatPageLayoutWithTabsAndWidgets({
        layout: layouts[0],
        ...maps,
      }),
    ).toEqual(
      reconstructFlatPageLayoutsWithTabsAndWidgets({ layouts, ...maps })[0],
    );
  });
});
