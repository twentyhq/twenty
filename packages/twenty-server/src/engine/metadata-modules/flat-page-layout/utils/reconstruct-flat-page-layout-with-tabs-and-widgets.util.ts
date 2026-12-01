import { isDefined } from 'twenty-shared/utils';

import { type FlatPageLayoutFilterMaps } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter-maps.type';
import { type FlatPageLayoutFilter } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter.type';
import { reconstructFlatPageLayoutFilters } from 'src/engine/metadata-modules/flat-page-layout-filter/utils/reconstruct-flat-page-layout-filters.util';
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
  filters: FlatPageLayoutFilter[];
};

const getResolvedPageLayoutTabId = (widget: FlatPageLayoutWidget): string =>
  resolveEffectiveFlatEntityProperty({
    metadataName: 'pageLayoutWidget',
    flatEntity: widget,
    property: 'pageLayoutTabId',
  });

export const reconstructFlatPageLayoutWithTabsAndWidgets = ({
  layout,
  flatPageLayoutTabMaps,
  flatPageLayoutWidgetMaps,
  flatPageLayoutFilterMaps,
}: {
  layout: FlatPageLayout;
  flatPageLayoutTabMaps: FlatPageLayoutTabMaps;
  flatPageLayoutWidgetMaps: FlatPageLayoutWidgetMaps;
  flatPageLayoutFilterMaps: FlatPageLayoutFilterMaps;
}): FlatPageLayoutWithTabsAndWidgets => {
  const tabs = Object.values(flatPageLayoutTabMaps.byUniversalIdentifier)
    .filter(isDefined)
    .filter(
      (tab) => tab.pageLayoutId === layout.id && !isDefined(tab.deletedAt),
    )
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));

  const tabsWithWidgets: FlatPageLayoutTabWithWidgets[] = tabs.map((tab) => {
    const widgets = Object.values(
      flatPageLayoutWidgetMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .filter(
        (widget) =>
          getResolvedPageLayoutTabId(widget) === tab.id &&
          !isDefined(widget.deletedAt),
      );

    return {
      ...tab,
      widgets,
      widgetIds: widgets.map((widget) => widget.id),
    };
  });

  const filters = reconstructFlatPageLayoutFilters({
    pageLayoutId: layout.id,
    flatPageLayoutFilterMaps,
  });

  return {
    ...layout,
    tabs: tabsWithWidgets,
    tabIds: tabsWithWidgets.map((tab) => tab.id),
    filters,
    filterIds: filters.map((filter) => filter.id),
  };
};
