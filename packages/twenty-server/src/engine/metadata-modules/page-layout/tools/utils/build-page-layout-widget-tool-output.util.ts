import omit from 'lodash.omit';
import { isDefined } from 'twenty-shared/utils';

import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type PageLayoutWidgetDTO } from 'src/engine/metadata-modules/page-layout-widget/dtos/page-layout-widget.dto';
import { type AllPageLayoutWidgetConfiguration } from 'src/engine/metadata-modules/page-layout-widget/types/all-page-layout-widget-configuration.type';
import { type PageLayoutWidgetToolOutput } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-tool-output.type';
import { type WidgetToolOutputMaps } from 'src/engine/metadata-modules/page-layout/tools/types/widget-tool-output-maps.type';
import { addFieldNamesToWidgetConfiguration } from 'src/engine/metadata-modules/page-layout/tools/utils/add-field-names-to-widget-configuration.util';
import { getPageLayoutWidgetLayoutAndView } from 'src/engine/metadata-modules/page-layout/tools/utils/get-page-layout-widget-layout-and-view.util';

export const buildPageLayoutWidgetToolOutput = ({
  widget,
  maps,
}: {
  widget: Pick<
    PageLayoutWidgetDTO,
    'id' | 'title' | 'type' | 'position' | 'objectMetadataId'
  > & { configuration: AllPageLayoutWidgetConfiguration };
  maps: WidgetToolOutputMaps;
}): PageLayoutWidgetToolOutput => {
  const { layout, view } = getPageLayoutWidgetLayoutAndView({
    configuration: widget.configuration,
    flatViewMaps: maps.flatViewMaps,
  });
  const configuration =
    'viewId' in widget.configuration && !isDefined(view)
      ? omit(widget.configuration, 'viewId')
      : widget.configuration;

  return {
    id: widget.id,
    title: widget.title,
    type: widget.type,
    position: widget.position ?? null,
    objectName: isDefined(widget.objectMetadataId)
      ? (findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: widget.objectMetadataId,
          flatEntityMaps: maps.flatObjectMetadataMaps,
        })?.nameSingular ?? null)
      : null,
    layout,
    configuration: addFieldNamesToWidgetConfiguration({
      configuration,
      flatFieldMetadataMaps: maps.flatFieldMetadataMaps,
    }),
  };
};
