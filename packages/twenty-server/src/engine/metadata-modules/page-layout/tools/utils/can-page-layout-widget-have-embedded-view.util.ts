import { isDefined } from 'twenty-shared/utils';

import { isFlatPageLayoutWidgetConfigurationOfType } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/is-flat-page-layout-widget-configuration-of-type.util';
import { type PageLayoutWidgetViewToolContext } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-view-tool-context.type';
import { type PageLayoutWidgetViewToolMaps } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-view-tool-maps.type';
import { getFieldWidgetDisplayModeOptions } from 'src/engine/metadata-modules/page-layout/tools/utils/get-field-widget-display-mode-options.util';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';

export const canPageLayoutWidgetHaveEmbeddedView = ({
  flatWidget,
  widgetViewState,
  flatEntityMaps,
}: Pick<PageLayoutWidgetViewToolContext, 'flatWidget' | 'widgetViewState'> & {
  flatEntityMaps: Pick<PageLayoutWidgetViewToolMaps, 'flatFieldMetadataMaps'>;
}): boolean => {
  if (
    isDefined(widgetViewState) ||
    isFlatPageLayoutWidgetConfigurationOfType(
      flatWidget,
      WidgetConfigurationType.RECORD_TABLE,
    )
  ) {
    return true;
  }

  if (
    !isFlatPageLayoutWidgetConfigurationOfType(
      flatWidget,
      WidgetConfigurationType.FIELD,
    )
  ) {
    return false;
  }

  if (isDefined(flatWidget.configuration.nestedRelationFieldMetadataId)) {
    return true;
  }

  const fieldWidgetDisplayModeOptions = getFieldWidgetDisplayModeOptions({
    fieldMetadataId: flatWidget.configuration.fieldMetadataId,
    flatFieldMetadataMaps: flatEntityMaps.flatFieldMetadataMaps,
  });

  return (
    !isDefined(fieldWidgetDisplayModeOptions) ||
    fieldWidgetDisplayModeOptions.availableDisplayModes.includes(
      FieldDisplayMode.TABLE,
    )
  );
};
