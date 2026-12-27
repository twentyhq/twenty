import { isNonEmptyString } from '@sniptt/guards';
import { getRecordTableWidgetLayout, isDefined } from 'twenty-shared/utils';

import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';

const findActiveView = ({
  viewId,
  visibleFlatViewById,
}: {
  viewId: string;
  visibleFlatViewById: Map<string, FlatView>;
}): FlatView | null => {
  const storedFlatView = visibleFlatViewById.get(viewId);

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
  visibleFlatViewById,
}: {
  configuration: FlatPageLayoutWidget['configuration'];
  visibleFlatViewById: Map<string, FlatView>;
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
    ? findActiveView({ viewId: configuration.viewId, visibleFlatViewById })
    : null;

  return {
    layout:
      configurationType === WidgetConfigurationType.FIELDS
        ? null
        : getRecordTableWidgetLayout(view?.type),
    view,
  };
};
