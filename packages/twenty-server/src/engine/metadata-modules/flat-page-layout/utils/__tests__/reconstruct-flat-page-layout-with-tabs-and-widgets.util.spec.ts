import { type FlatPageLayoutTabMaps } from 'src/engine/metadata-modules/flat-page-layout-tab/types/flat-page-layout-tab-maps.type';
import { type FlatPageLayoutWidgetMaps } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget-maps.type';
import { type FlatPageLayout } from 'src/engine/metadata-modules/flat-page-layout/types/flat-page-layout.type';
import { reconstructFlatPageLayoutsWithTabsAndWidgets } from 'src/engine/metadata-modules/flat-page-layout/utils/reconstruct-flat-page-layout-with-tabs-and-widgets.util';

const deletedAt = '2026-01-01T00:00:00.000Z';

describe('reconstructFlatPageLayoutsWithTabsAndWidgets', () => {
  it('should attach active tabs and widgets to each layout, honoring overrides and order', () => {
    const result = reconstructFlatPageLayoutsWithTabsAndWidgets({
      layouts: [
        { id: 'layout-1' },
        { id: 'layout-2' },
        { id: 'layout-empty' },
      ] as FlatPageLayout[],
      flatPageLayoutTabMaps: {
        byUniversalIdentifier: {
          last: { id: 'tab-last', pageLayoutId: 'layout-1', position: 2 },
          first: { id: 'tab-first', pageLayoutId: 'layout-1', position: 1 },
          deleted: { id: 'tab-deleted', pageLayoutId: 'layout-1', deletedAt },
          other: { id: 'tab-other', pageLayoutId: 'layout-2', position: 0 },
        },
      } as unknown as FlatPageLayoutTabMaps,
      flatPageLayoutWidgetMaps: {
        byUniversalIdentifier: {
          b: { id: 'widget-b', pageLayoutTabId: 'tab-first' },
          a: { id: 'widget-a', pageLayoutTabId: 'tab-first' },
          deleted: { id: 'deleted', pageLayoutTabId: 'tab-first', deletedAt },
          moved: {
            id: 'widget-moved',
            pageLayoutTabId: 'tab-first',
            applicationUniversalIdentifier: 'app',
            overrides: { app: { pageLayoutTabId: 'tab-other' } },
          },
        },
      } as unknown as FlatPageLayoutWidgetMaps,
    });

    expect(
      result.map(({ tabs }) =>
        tabs.map(({ id, widgetIds }) => ({ id, widgetIds })),
      ),
    ).toEqual([
      [
        { id: 'tab-first', widgetIds: ['widget-b', 'widget-a'] },
        { id: 'tab-last', widgetIds: [] },
      ],
      [{ id: 'tab-other', widgetIds: ['widget-moved'] }],
      [],
    ]);
  });
});
