import { type WorkspaceCacheDataMap } from 'src/engine/workspace-cache/types/workspace-cache-key.type';

export type PageLayoutWidgetViewToolMaps = Pick<
  WorkspaceCacheDataMap,
  | 'flatPageLayoutWidgetMaps'
  | 'flatPageLayoutTabMaps'
  | 'flatPageLayoutMaps'
  | 'flatObjectMetadataMaps'
  | 'flatFieldMetadataMaps'
  | 'flatViewMaps'
  | 'flatViewFieldMaps'
  | 'flatViewFilterMaps'
  | 'flatViewFilterGroupMaps'
  | 'flatViewSortMaps'
  | 'flatRoleMaps'
>;
