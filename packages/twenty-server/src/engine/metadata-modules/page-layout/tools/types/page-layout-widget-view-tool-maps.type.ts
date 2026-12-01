import { type PAGE_LAYOUT_WIDGET_VIEW_TOOL_MAPS_KEYS } from 'src/engine/metadata-modules/page-layout/tools/constants/page-layout-widget-view-tool-maps-keys.constant';
import { type WorkspaceCacheDataMap } from 'src/engine/workspace-cache/types/workspace-cache-key.type';

export type PageLayoutWidgetViewToolMaps = Pick<
  WorkspaceCacheDataMap,
  (typeof PAGE_LAYOUT_WIDGET_VIEW_TOOL_MAPS_KEYS)[number]
>;
