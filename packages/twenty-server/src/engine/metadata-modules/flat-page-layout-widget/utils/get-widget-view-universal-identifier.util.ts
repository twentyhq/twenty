import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { type UniversalFlatPageLayoutWidget } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-widget.type';

export const getWidgetViewUniversalIdentifier = (
  configuration:
    | UniversalFlatPageLayoutWidget['universalConfiguration']
    | null
    | undefined,
) => {
  switch (configuration?.configurationType) {
    case WidgetConfigurationType.FIELDS:
    case WidgetConfigurationType.RECORD_TABLE:
      return configuration.viewUniversalIdentifier;
    case WidgetConfigurationType.FIELD:
      return configuration.viewId;
    default:
      return undefined;
  }
};
