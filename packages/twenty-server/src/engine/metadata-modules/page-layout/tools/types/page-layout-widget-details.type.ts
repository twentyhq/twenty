import { type PageLayoutType } from 'twenty-shared/types';

import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type PageLayoutWidgetDTO } from 'src/engine/metadata-modules/page-layout-widget/dtos/page-layout-widget.dto';
import { type PageLayoutWidgetVisibility } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-visibility.type';
import { type ViewDTO } from 'src/engine/metadata-modules/view/dtos/view.dto';
import { type WorkspaceCacheDataMap } from 'src/engine/workspace-cache/types/workspace-cache-key.type';

export type WidgetView = ViewDTO & { objectMetadata: FlatObjectMetadata };

export type PageLayoutWidgetDetails = {
  widget: PageLayoutWidgetDTO;
  pageLayout: { id: string; type: PageLayoutType; objectName?: string };
  layout: string | null;
  view: WidgetView | null;
  viewUnavailableReason: string | null;
  visibility: PageLayoutWidgetVisibility;
  flatFieldMetadataMaps: WorkspaceCacheDataMap['flatFieldMetadataMaps'];
  flatObjectMetadataMaps: WorkspaceCacheDataMap['flatObjectMetadataMaps'];
};
