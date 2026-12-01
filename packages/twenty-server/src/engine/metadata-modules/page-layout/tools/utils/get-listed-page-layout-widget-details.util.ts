import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { isFlatPageLayoutWidgetConfigurationOfType } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/is-flat-page-layout-widget-configuration-of-type.util';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { type PageLayoutWidgetLayout } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-layout.type';
import { getFieldNameById } from 'src/engine/metadata-modules/page-layout/tools/utils/get-field-name-by-id.util';
import { getPageLayoutWidgetLayout } from 'src/engine/metadata-modules/page-layout/tools/utils/get-page-layout-widget-layout.util';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { resolveWidgetViewId } from 'src/engine/metadata-modules/page-layout-widget/utils/resolve-widget-view-id.util';

export const getListedPageLayoutWidgetDetails = ({
  widgetId,
  flatPageLayoutWidgetMaps,
  flatViewMaps,
  flatFieldMetadataMaps,
}: {
  widgetId: string;
  flatPageLayoutWidgetMaps: FlatEntityMaps<FlatPageLayoutWidget>;
  flatViewMaps: FlatEntityMaps<FlatView>;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}): { layout: PageLayoutWidgetLayout | null; fieldName: string | null } => {
  const storedFlatWidget = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: widgetId,
    flatEntityMaps: flatPageLayoutWidgetMaps,
  });

  if (!isDefined(storedFlatWidget)) {
    return { layout: null, fieldName: null };
  }

  const flatWidget = resolveEffectiveFlatEntity({
    metadataName: 'pageLayoutWidget',
    flatEntity: storedFlatWidget,
  });

  return {
    layout: getPageLayoutWidgetLayout({
      flatWidget,
      widgetViewIdResolution: resolveWidgetViewId(flatWidget),
      flatViewMaps,
    }),
    fieldName: getFieldNameById({
      fieldMetadataId: isFlatPageLayoutWidgetConfigurationOfType(
        flatWidget,
        WidgetConfigurationType.FIELD,
      )
        ? flatWidget.configuration.fieldMetadataId
        : undefined,
      flatFieldMetadataMaps,
    }),
  };
};
