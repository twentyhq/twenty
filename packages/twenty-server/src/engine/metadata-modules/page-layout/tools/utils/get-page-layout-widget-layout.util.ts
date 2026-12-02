import { isNonEmptyString } from '@sniptt/guards';
import { ViewType } from 'twenty-shared/types';
import { getViewLayoutFromViewType, isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { isFlatPageLayoutWidgetConfigurationOfType } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/is-flat-page-layout-widget-configuration-of-type.util';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { isViewVisibleToCaller } from 'src/engine/metadata-modules/view/utils/is-view-visible-to-caller.util';

const RECORD_TABLE_WIDGET_LAYOUTS = [
  ViewType.TABLE,
  ViewType.KANBAN,
  ViewType.LIST,
  ViewType.CALENDAR,
] as const;

const getViewLayout = ({
  viewId,
  flatViewMaps,
}: {
  viewId: string;
  flatViewMaps: FlatEntityMaps<FlatView>;
}): string => {
  const storedFlatView = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: viewId,
    flatEntityMaps: flatViewMaps,
  });

  if (
    !isDefined(storedFlatView) ||
    !isViewVisibleToCaller({ view: storedFlatView })
  ) {
    return ViewType.TABLE;
  }

  const flatView = resolveEffectiveFlatEntity({
    metadataName: 'view',
    flatEntity: storedFlatView,
  });

  if (!flatView.isActive) {
    return ViewType.TABLE;
  }

  const viewLayout = getViewLayoutFromViewType(flatView.type);

  return (
    RECORD_TABLE_WIDGET_LAYOUTS.find((layout) => layout === viewLayout) ??
    ViewType.TABLE
  );
};

export const getPageLayoutWidgetLayout = ({
  flatWidget,
  flatViewMaps,
}: {
  flatWidget: Pick<FlatPageLayoutWidget, 'configuration'>;
  flatViewMaps: FlatEntityMaps<FlatView>;
}): string | null => {
  if (
    isFlatPageLayoutWidgetConfigurationOfType(
      flatWidget,
      WidgetConfigurationType.FIELD,
    )
  ) {
    const { fieldDisplayMode, viewId } = flatWidget.configuration;

    if (fieldDisplayMode === FieldDisplayMode.TABLE) {
      return isNonEmptyString(viewId)
        ? getViewLayout({ viewId, flatViewMaps })
        : FieldDisplayMode.FIELD;
    }

    return fieldDisplayMode === FieldDisplayMode.VIEW
      ? FieldDisplayMode.FIELD
      : fieldDisplayMode;
  }

  if (
    isFlatPageLayoutWidgetConfigurationOfType(
      flatWidget,
      WidgetConfigurationType.RECORD_TABLE,
    )
  ) {
    const { viewId } = flatWidget.configuration;

    return isNonEmptyString(viewId)
      ? getViewLayout({ viewId, flatViewMaps })
      : ViewType.TABLE;
  }

  return null;
};
