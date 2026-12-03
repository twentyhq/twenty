import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { type MetadataUniversalFlatEntityAndRelatedFlatEntityMapsForValidation } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity-and-related-flat-entity-maps-for-validation.type';
import { getPageLayoutFilterBindingValidationMessage } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/utils/get-page-layout-filter-binding-validation-message.util';
import { buildPageLayoutFilterBindingValidationError } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/validators/utils/build-page-layout-filter-binding-validation-error.util';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';
import { resolveEffectiveUniversalFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-universal-flat-entity.util';
import { type UniversalFlatPageLayoutFilterBinding } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-filter-binding.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

export const validatePageLayoutFilterBindingTarget = ({
  binding,
  shouldIgnoreUnavailableTargets = false,
  flatEntityMaps: {
    flatFieldMetadataMaps,
    flatPageLayoutFilterMaps,
    flatPageLayoutTabMaps,
    flatPageLayoutWidgetMaps,
  },
}: {
  binding: Pick<
    UniversalFlatPageLayoutFilterBinding,
    | 'pageLayoutFilterUniversalIdentifier'
    | 'pageLayoutWidgetUniversalIdentifier'
    | 'fieldMetadataUniversalIdentifier'
  >;
  flatEntityMaps: MetadataUniversalFlatEntityAndRelatedFlatEntityMapsForValidation<'pageLayoutFilterBinding'>;
  shouldIgnoreUnavailableTargets?: boolean;
}): FlatEntityValidationError | undefined => {
  const filter =
    flatPageLayoutFilterMaps.byUniversalIdentifier[
      binding.pageLayoutFilterUniversalIdentifier
    ];
  const widget =
    flatPageLayoutWidgetMaps.byUniversalIdentifier[
      binding.pageLayoutWidgetUniversalIdentifier
    ];
  const field =
    flatFieldMetadataMaps.byUniversalIdentifier[
      binding.fieldMetadataUniversalIdentifier
    ];

  if (
    !isDefined(filter) ||
    isDefined(filter.deletedAt) ||
    !resolveEffectiveFlatEntityProperty({
      metadataName: 'pageLayoutFilter',
      flatEntity: filter,
      property: 'isActive',
    })
  ) {
    return shouldIgnoreUnavailableTargets
      ? undefined
      : buildPageLayoutFilterBindingValidationError(
          msg`Choose an active filter on this layout.`,
        );
  }

  const effectiveWidget = isDefined(widget)
    ? resolveEffectiveUniversalFlatEntity({
        metadataName: 'pageLayoutWidget',
        universalFlatEntity: widget,
      })
    : undefined;
  const tab = isDefined(effectiveWidget)
    ? flatPageLayoutTabMaps.byUniversalIdentifier[
        effectiveWidget.pageLayoutTabUniversalIdentifier
      ]
    : undefined;
  const userFriendlyMessage = getPageLayoutFilterBindingValidationMessage({
    filter: {
      pageLayoutId: filter.pageLayoutUniversalIdentifier,
      type: filter.type,
    },
    shouldIgnoreUnavailableTargets,
    widget: isDefined(effectiveWidget)
      ? {
          ...effectiveWidget,
          objectMetadataId: effectiveWidget.objectMetadataUniversalIdentifier,
        }
      : undefined,
    tab: isDefined(tab)
      ? {
          deletedAt: tab.deletedAt,
          pageLayoutId: tab.pageLayoutUniversalIdentifier,
          isActive: resolveEffectiveFlatEntityProperty({
            metadataName: 'pageLayoutTab',
            flatEntity: tab,
            property: 'isActive',
          }),
        }
      : undefined,
    field: isDefined(field)
      ? {
          type: field.type,
          objectMetadataId: field.objectMetadataUniversalIdentifier,
          isActive: resolveEffectiveFlatEntityProperty({
            metadataName: 'fieldMetadata',
            flatEntity: field,
            property: 'isActive',
          }),
        }
      : undefined,
  });

  return isDefined(userFriendlyMessage)
    ? buildPageLayoutFilterBindingValidationError(userFriendlyMessage)
    : undefined;
};
