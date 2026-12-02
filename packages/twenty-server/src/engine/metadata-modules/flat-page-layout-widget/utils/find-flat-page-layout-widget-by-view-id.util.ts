import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { isFlatPageLayoutWidgetConfigurationOfType } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/is-flat-page-layout-widget-configuration-of-type.util';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';

export const findFlatPageLayoutWidgetByViewId = ({
  flatPageLayoutWidgetMaps,
  viewId,
}: {
  flatPageLayoutWidgetMaps: FlatEntityMaps<FlatPageLayoutWidget>;
  viewId: string;
}): FlatPageLayoutWidget | undefined =>
  Object.values(flatPageLayoutWidgetMaps.byUniversalIdentifier)
    .filter(isDefined)
    .find(
      (flatWidget) =>
        !isDefined(flatWidget.deletedAt) &&
        resolveEffectiveFlatEntityProperty({
          metadataName: 'pageLayoutWidget',
          flatEntity: flatWidget,
          property: 'isActive',
        }) &&
        (isFlatPageLayoutWidgetConfigurationOfType(
          flatWidget,
          WidgetConfigurationType.RECORD_TABLE,
        ) ||
          isFlatPageLayoutWidgetConfigurationOfType(
            flatWidget,
            WidgetConfigurationType.FIELD,
          )) &&
        flatWidget.configuration.viewId === viewId,
    );
