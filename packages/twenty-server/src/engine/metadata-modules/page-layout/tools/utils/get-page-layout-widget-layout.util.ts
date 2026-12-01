import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { isFlatPageLayoutWidgetConfigurationOfType } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/is-flat-page-layout-widget-configuration-of-type.util';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { PAGE_LAYOUT_WIDGET_LAYOUT_BY_FIELD_DISPLAY_MODE } from 'src/engine/metadata-modules/page-layout/tools/constants/page-layout-widget-layout-by-field-display-mode.constant';
import { type PageLayoutWidgetLayout } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-layout.type';
import { getRecordTableWidgetLayoutFromViewType } from 'src/engine/metadata-modules/page-layout/tools/utils/get-record-table-widget-layout-from-view-type.util';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { type WidgetViewIdResolution } from 'src/engine/metadata-modules/page-layout-widget/types/widget-view-id-resolution.type';
import { isViewVisibleToCaller } from 'src/engine/metadata-modules/view/utils/is-view-visible-to-caller.util';

export const getPageLayoutWidgetLayout = ({
  flatWidget,
  widgetViewIdResolution,
  flatViewMaps,
}: {
  flatWidget: Pick<FlatPageLayoutWidget, 'configuration'>;
  widgetViewIdResolution: WidgetViewIdResolution;
  flatViewMaps: FlatEntityMaps<FlatView>;
}): PageLayoutWidgetLayout | null => {
  switch (widgetViewIdResolution.status) {
    case 'NOT_VIEW_WIDGET':
      return null;
    case 'INLINE_FIELD':
      return PAGE_LAYOUT_WIDGET_LAYOUT_BY_FIELD_DISPLAY_MODE[
        widgetViewIdResolution.fieldDisplayMode
      ];
    case 'NO_VIEW':
      return isFlatPageLayoutWidgetConfigurationOfType(
        flatWidget,
        WidgetConfigurationType.FIELD,
      )
        ? 'FIELD'
        : 'TABLE';
    case 'VIEW_BACKED': {
      const storedFlatView = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: widgetViewIdResolution.viewId,
        flatEntityMaps: flatViewMaps,
      });

      if (
        !isDefined(storedFlatView) ||
        !isViewVisibleToCaller({ view: storedFlatView })
      ) {
        return 'TABLE';
      }

      const flatView = resolveEffectiveFlatEntity({
        metadataName: 'view',
        flatEntity: storedFlatView,
      });

      if (flatView.isActive === false) {
        return 'TABLE';
      }

      return getRecordTableWidgetLayoutFromViewType(flatView.type) ?? 'TABLE';
    }
  }
};
