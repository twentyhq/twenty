import { isDefined } from 'twenty-shared/utils';

import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { isFlatPageLayoutWidgetConfigurationOfType } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/is-flat-page-layout-widget-configuration-of-type.util';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';

export const getFieldsWidgetViewId = (
  widget: Pick<FlatPageLayoutWidget, 'configuration'>,
): string | undefined => {
  if (
    !isFlatPageLayoutWidgetConfigurationOfType(
      widget,
      WidgetConfigurationType.FIELDS,
    )
  ) {
    return undefined;
  }

  const { viewId } = widget.configuration;

  return isDefined(viewId) ? viewId : undefined;
};
