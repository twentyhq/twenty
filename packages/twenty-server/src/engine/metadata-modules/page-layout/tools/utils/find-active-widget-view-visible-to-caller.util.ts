import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { findFlatViewVisibleToCaller } from 'src/engine/metadata-modules/flat-view/utils/find-flat-view-visible-to-caller.util';

export const findActiveWidgetViewVisibleToCaller = ({
  configuration,
  flatViewMaps,
}: {
  configuration: FlatPageLayoutWidget['configuration'];
  flatViewMaps: FlatEntityMaps<FlatView>;
}): FlatView | undefined => {
  if (
    (configuration.configurationType !== WidgetConfigurationType.FIELD &&
      configuration.configurationType !==
        WidgetConfigurationType.RECORD_TABLE) ||
    !isNonEmptyString(configuration.viewId)
  ) {
    return undefined;
  }

  const storedView = findFlatViewVisibleToCaller({
    viewId: configuration.viewId,
    flatViewMaps,
  });

  if (!isDefined(storedView)) {
    return undefined;
  }

  const view = resolveEffectiveFlatEntity({
    metadataName: 'view',
    flatEntity: storedView,
  });

  return view.isActive ? view : undefined;
};
