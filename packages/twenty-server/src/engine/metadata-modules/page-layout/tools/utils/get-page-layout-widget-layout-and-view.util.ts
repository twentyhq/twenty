import { isNonEmptyString } from '@sniptt/guards';
import { getRecordTableWidgetLayout, isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';

const findActiveView = ({
  viewId,
  flatViewMaps,
}: {
  viewId: string;
  flatViewMaps: FlatEntityMaps<FlatView>;
}): FlatView | null => {
  const storedFlatView = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: viewId,
    flatEntityMaps: flatViewMaps,
  });

  if (!isDefined(storedFlatView) || isDefined(storedFlatView.deletedAt)) {
    return null;
  }

  const flatView = resolveEffectiveFlatEntity({
    metadataName: 'view',
    flatEntity: storedFlatView,
  });

  return flatView.isActive ? flatView : null;
};

export const getPageLayoutWidgetLayoutAndView = ({
  configuration,
  flatViewMaps,
}: {
  configuration: FlatPageLayoutWidget['configuration'];
  flatViewMaps: FlatEntityMaps<FlatView>;
}): { layout: string | null; view: FlatView | null } => {
  const { configurationType } = configuration;

  if (configurationType === WidgetConfigurationType.FIELD) {
    const { fieldDisplayMode, viewId } = configuration;
    if (fieldDisplayMode !== FieldDisplayMode.TABLE) {
      return {
        layout:
          fieldDisplayMode === FieldDisplayMode.VIEW
            ? FieldDisplayMode.FIELD
            : fieldDisplayMode,
        view: null,
      };
    }
    if (!isNonEmptyString(viewId)) {
      return { layout: FieldDisplayMode.FIELD, view: null };
    }
  } else if (
    configurationType !== WidgetConfigurationType.RECORD_TABLE &&
    configurationType !== WidgetConfigurationType.FIELDS
  ) {
    return { layout: null, view: null };
  }

  const view = isNonEmptyString(configuration.viewId)
    ? findActiveView({ viewId: configuration.viewId, flatViewMaps })
    : null;

  return {
    layout:
      configurationType === WidgetConfigurationType.FIELDS
        ? null
        : getRecordTableWidgetLayout(view?.type),
    view,
  };
};
