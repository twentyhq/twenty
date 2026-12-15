import { isDefined } from 'twenty-shared/utils';

import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type PageLayoutDTO } from 'src/engine/metadata-modules/page-layout/dtos/page-layout.dto';
import { type PageLayoutToolOutput } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-tool-output.type';
import { type WidgetToolOutputMaps } from 'src/engine/metadata-modules/page-layout/tools/types/widget-tool-output-maps.type';
import { buildPageLayoutWidgetToolOutput } from 'src/engine/metadata-modules/page-layout/tools/utils/build-page-layout-widget-tool-output.util';

export const buildPageLayoutToolOutput = ({
  pageLayout,
  dashboardId,
  maps,
}: {
  pageLayout: PageLayoutDTO;
  dashboardId?: string;
  maps: WidgetToolOutputMaps;
}): PageLayoutToolOutput => ({
  id: pageLayout.id,
  name: pageLayout.name,
  type: pageLayout.type,
  objectName: isDefined(pageLayout.objectMetadataId)
    ? (findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: pageLayout.objectMetadataId,
        flatEntityMaps: maps.flatObjectMetadataMaps,
      })?.nameSingular ?? null)
    : null,
  ...(isDefined(dashboardId) && { dashboardId }),
  tabs: (pageLayout.tabs ?? [])
    .filter((tab) => tab.isActive)
    .sort((tabA, tabB) => tabA.position - tabB.position)
    .map((tab) => ({
      id: tab.id,
      title: tab.title,
      icon: tab.icon ?? null,
      layoutMode: tab.layoutMode,
      widgets: (tab.widgets ?? [])
        .filter((widget) => widget.isActive)
        .map((widget) => buildPageLayoutWidgetToolOutput({ widget, maps })),
    })),
});
