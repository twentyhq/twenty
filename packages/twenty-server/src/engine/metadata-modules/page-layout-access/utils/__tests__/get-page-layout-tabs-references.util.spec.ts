import { getPageLayoutTabsReferences } from 'src/engine/metadata-modules/page-layout-access/utils/get-page-layout-tabs-references.util';

describe('getPageLayoutTabsReferences', () => {
  it('should collect the tabs, widgets and views of a page', () => {
    expect(
      getPageLayoutTabsReferences([
        {
          id: 'first-tab',
          widgets: [
            {
              id: 'table',
              pageLayoutTabId: 'first-tab',
              configuration: { viewId: 'view' },
            },
            {
              id: 'moved',
              pageLayoutTabId: 'tab-of-another-page',
              configuration: null,
            },
          ],
        },
        { id: 'empty-tab', widgets: [] },
      ]),
    ).toEqual({
      pageLayoutTabIds: [
        'first-tab',
        'empty-tab',
        'first-tab',
        'tab-of-another-page',
      ],
      pageLayoutWidgetIds: ['table', 'moved'],
      viewReferences: [{ widgetId: 'table', viewId: 'view' }],
    });
  });
});
