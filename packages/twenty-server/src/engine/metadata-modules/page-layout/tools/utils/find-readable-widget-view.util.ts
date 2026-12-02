import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { isViewVisibleToCaller } from 'src/engine/metadata-modules/view/utils/is-view-visible-to-caller.util';

export const findReadableWidgetView = ({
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

  const storedView = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: configuration.viewId,
    flatEntityMaps: flatViewMaps,
  });

  if (!isDefined(storedView) || !isViewVisibleToCaller({ view: storedView })) {
    return undefined;
  }

  const view = resolveEffectiveFlatEntity({
    metadataName: 'view',
    flatEntity: storedView,
  });

  return view.isActive ? view : undefined;
};
