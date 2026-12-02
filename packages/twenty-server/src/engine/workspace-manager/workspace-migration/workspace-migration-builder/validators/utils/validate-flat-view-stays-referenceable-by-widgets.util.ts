import { msg, t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { canWidgetReferenceView } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/can-widget-reference-view.util';
import { getViewUniversalIdentifierFromWidgetUniversalConfiguration } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/get-view-universal-identifier-from-widget-universal-configuration.util';
import { resolveEffectiveUniversalFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-universal-flat-entity-property.util';
import { ViewExceptionCode } from 'src/engine/metadata-modules/view/exceptions/view.exception';
import { type AllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/all-universal-flat-entity-maps.type';
import { type UniversalFlatView } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

export const validateFlatViewStaysReferenceableByWidgets = ({
  existingFlatView,
  updatedFlatView,
  flatPageLayoutWidgetMaps,
}: {
  existingFlatView: UniversalFlatView;
  updatedFlatView: UniversalFlatView;
  flatPageLayoutWidgetMaps: AllUniversalFlatEntityMaps['flatPageLayoutWidgetMaps'];
}): FlatEntityValidationError[] => {
  if (
    !canWidgetReferenceView(existingFlatView) ||
    canWidgetReferenceView(updatedFlatView)
  ) {
    return [];
  }

  const isViewUsedByWidget = Object.values(
    flatPageLayoutWidgetMaps.byUniversalIdentifier,
  ).some(
    (widget) =>
      isDefined(widget) &&
      getViewUniversalIdentifierFromWidgetUniversalConfiguration(
        resolveEffectiveUniversalFlatEntityProperty({
          metadataName: 'pageLayoutWidget',
          universalFlatEntity: widget,
          property: 'universalConfiguration',
        }),
      ) === updatedFlatView.universalIdentifier,
  );

  if (!isViewUsedByWidget) {
    return [];
  }

  return [
    {
      code: ViewExceptionCode.INVALID_VIEW_DATA,
      message: t`A view used by a widget cannot be made private`,
      userFriendlyMessage: msg`A view used by a widget cannot be made private`,
    },
  ];
};
