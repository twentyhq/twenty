import groupBy from 'lodash.groupby';
import { isDefined } from 'twenty-shared/utils';

import { type FlatPageLayoutTabMaps } from 'src/engine/metadata-modules/flat-page-layout-tab/types/flat-page-layout-tab-maps.type';
import { type FlatPageLayoutTab } from 'src/engine/metadata-modules/flat-page-layout-tab/types/flat-page-layout-tab.type';
import { type FlatPageLayoutWidgetMaps } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget-maps.type';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { type FlatPageLayout } from 'src/engine/metadata-modules/flat-page-layout/types/flat-page-layout.type';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';

export type FlatPageLayoutTabWithWidgets = FlatPageLayoutTab & {
  widgets: FlatPageLayoutWidget[];
};

export type FlatPageLayoutWithTabsAndWidgets = FlatPageLayout & {
  tabs: FlatPageLayoutTabWithWidgets[];
};

const getResolvedPageLayoutTabId = (widget: FlatPageLayoutWidget): string =>
  resolveEffectiveFlatEntityProperty({
    metadataName: 'pageLayoutWidget',
    flatEntity: widget,
    property: 'pageLayoutTabId',
  });

export const reconstructFlatPageLayoutsWithTabsAndWidgets = ({
  layouts,
  flatPageLayoutTabMaps,
  flatPageLayoutWidgetMaps,
}: {
  layouts: FlatPageLayout[];
  flatPageLayoutTabMaps: FlatPageLayoutTabMaps;
  flatPageLayoutWidgetMaps: FlatPageLayoutWidgetMaps;
}): FlatPageLayoutWithTabsAndWidgets[] => {
  const activeTabs = Object.values(flatPageLayoutTabMaps.byUniversalIdentifier)
    .filter(isDefined)
    .filter((tab) => !isDefined(tab.deletedAt))
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  const activeWidgets = Object.values(
    flatPageLayoutWidgetMaps.byUniversalIdentifier,
  )
    .filter(isDefined)
    .filter((widget) => !isDefined(widget.deletedAt));

  const tabsByLayoutId = groupBy(activeTabs, (tab) => tab.pageLayoutId);
  const widgetsByTabId = groupBy(activeWidgets, getResolvedPageLayoutTabId);

  return layouts.map((layout) => {
    const tabs = (tabsByLayoutId[layout.id] ?? []).map((tab) => {
      const widgets = widgetsByTabId[tab.id] ?? [];

      return {
        ...tab,
        widgets,
        widgetIds: widgets.map((widget) => widget.id),
      };
    });

    return { ...layout, tabs, tabIds: tabs.map((tab) => tab.id) };
  });
};

export const reconstructFlatPageLayoutWithTabsAndWidgets = ({
  layout,
  flatPageLayoutTabMaps,
  flatPageLayoutWidgetMaps,
}: {
  layout: FlatPageLayout;
  flatPageLayoutTabMaps: FlatPageLayoutTabMaps;
  flatPageLayoutWidgetMaps: FlatPageLayoutWidgetMaps;
}): FlatPageLayoutWithTabsAndWidgets =>
  reconstructFlatPageLayoutsWithTabsAndWidgets({
    layouts: [layout],
    flatPageLayoutTabMaps,
    flatPageLayoutWidgetMaps,
  })[0];
