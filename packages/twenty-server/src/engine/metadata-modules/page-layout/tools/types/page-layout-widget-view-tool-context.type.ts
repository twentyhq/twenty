import { type PageLayoutType } from 'twenty-shared/types';

import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { type PageLayoutWidgetViewToolMaps } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-view-tool-maps.type';
import { type WidgetViewSnapshot } from 'src/engine/metadata-modules/page-layout/tools/types/widget-view-snapshot.type';
import { type WidgetViewIdResolution } from 'src/engine/metadata-modules/page-layout-widget/types/widget-view-id-resolution.type';

export type WidgetViewState =
  | { status: 'VISIBLE'; snapshot: WidgetViewSnapshot }
  | { status: 'PRIVATE' }
  | { status: 'NOT_WIDGET_VIEW'; flatView: FlatView }
  | { status: 'MISSING' };

export type PageLayoutWidgetViewToolContext = {
  flatWidget: FlatPageLayoutWidget;
  pageLayout: {
    id: string;
    type: PageLayoutType;
    flatObjectMetadata: FlatObjectMetadata | undefined;
  };
  widgetViewIdResolution: WidgetViewIdResolution;
  widgetViewState: WidgetViewState | undefined;
  flatEntityMaps: PageLayoutWidgetViewToolMaps;
  isWidgetConditionalAvailabilityEnabled: boolean;
};
