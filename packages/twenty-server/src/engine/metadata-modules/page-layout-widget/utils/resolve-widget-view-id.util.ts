import { isNonEmptyString } from '@sniptt/guards';

import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { isFlatPageLayoutWidgetConfigurationOfType } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/is-flat-page-layout-widget-configuration-of-type.util';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { type WidgetViewIdResolution } from 'src/engine/metadata-modules/page-layout-widget/types/widget-view-id-resolution.type';

export const resolveWidgetViewId = (
  widget: Pick<FlatPageLayoutWidget, 'configuration'>,
): WidgetViewIdResolution => {
  if (
    isFlatPageLayoutWidgetConfigurationOfType(
      widget,
      WidgetConfigurationType.RECORD_TABLE,
    )
  ) {
    const { viewId } = widget.configuration;

    return isNonEmptyString(viewId)
      ? { status: 'VIEW_BACKED', viewId }
      : { status: 'NO_VIEW' };
  }

  if (
    !isFlatPageLayoutWidgetConfigurationOfType(
      widget,
      WidgetConfigurationType.FIELD,
    )
  ) {
    return { status: 'NOT_VIEW_WIDGET' };
  }

  const { fieldDisplayMode, viewId } = widget.configuration;

  if (fieldDisplayMode !== FieldDisplayMode.TABLE) {
    return {
      status: 'INLINE_FIELD',
      fieldDisplayMode,
      storedViewId: isNonEmptyString(viewId) ? viewId : undefined,
    };
  }

  return isNonEmptyString(viewId)
    ? { status: 'VIEW_BACKED', viewId }
    : { status: 'NO_VIEW' };
};
