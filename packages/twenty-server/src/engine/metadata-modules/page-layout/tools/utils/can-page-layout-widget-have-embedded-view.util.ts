import { isDefined } from 'twenty-shared/utils';

import { isFlatPageLayoutWidgetConfigurationOfType } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/is-flat-page-layout-widget-configuration-of-type.util';
import { type PageLayoutWidgetViewToolContext } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-view-tool-context.type';
import { getFieldWidgetDisplayModeOptions } from 'src/engine/metadata-modules/page-layout/tools/utils/get-field-widget-display-mode-options.util';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';

export const canPageLayoutWidgetHaveEmbeddedView = ({
  flatWidget,
  widgetViewIdResolution,
  flatEntityMaps,
}: Pick<
  PageLayoutWidgetViewToolContext,
  'flatWidget' | 'widgetViewIdResolution' | 'flatEntityMaps'
>): boolean => {
  if (widgetViewIdResolution.status === 'NOT_VIEW_WIDGET') {
    return false;
  }

  if (
    widgetViewIdResolution.status === 'VIEW_BACKED' ||
    !isFlatPageLayoutWidgetConfigurationOfType(
      flatWidget,
      WidgetConfigurationType.FIELD,
    )
  ) {
    return true;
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
