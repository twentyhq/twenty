import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { type MetadataUniversalFlatEntityAndRelatedFlatEntityMapsForValidation } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity-and-related-flat-entity-maps-for-validation.type';
import { getPageLayoutFilterBindingInvalidReason } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/utils/get-page-layout-filter-binding-invalid-reason.util';
import { buildPageLayoutFilterBindingValidationError } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/validators/utils/build-page-layout-filter-binding-validation-error.util';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';
import { resolveEffectiveUniversalFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-universal-flat-entity.util';
import { type UniversalFlatPageLayoutFilterBinding } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-filter-binding.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

const INVALID_BINDING_MESSAGES = {
  LAYOUT_MISMATCH: msg`Filter and widget must belong to the same page layout`,
  UNSUPPORTED_WIDGET: msg`Filters can only be applied to chart and record table widgets`,
  FIELD_OBJECT_MISMATCH: msg`Choose a date field on the object used by this widget`,
  INCOMPATIBLE_FIELD_TYPE: msg`Choose a date or date-time field`,
};

export const validatePageLayoutFilterBindingTarget = ({
  binding,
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

  if (!isDefined(filter) || !isDefined(widget) || !isDefined(field)) {
    return buildPageLayoutFilterBindingValidationError(
      msg`Choose an existing filter, widget and date field`,
    );
  }

  const effectiveWidget = resolveEffectiveUniversalFlatEntity({
    metadataName: 'pageLayoutWidget',
    universalFlatEntity: widget,
  });
  const tab =
    flatPageLayoutTabMaps.byUniversalIdentifier[
      effectiveWidget.pageLayoutTabUniversalIdentifier
    ];

  if (
    !isDefined(tab) ||
    isDefined(tab.deletedAt) ||
    isDefined(widget.deletedAt) ||
    isDefined(filter.deletedAt) ||
    !effectiveWidget.isActive ||
    !resolveEffectiveFlatEntityProperty({
      metadataName: 'pageLayoutTab',
      flatEntity: tab,
      property: 'isActive',
    }) ||
    !resolveEffectiveFlatEntityProperty({
      metadataName: 'fieldMetadata',
      flatEntity: field,
      property: 'isActive',
    })
  ) {
    return buildPageLayoutFilterBindingValidationError(
      msg`Choose an available filter, widget and date field`,
    );
  }

  const invalidReason = getPageLayoutFilterBindingInvalidReason({
    filterPageLayoutId: filter.pageLayoutUniversalIdentifier,
    widgetPageLayoutId: tab.pageLayoutUniversalIdentifier,
    widgetType: widget.type,
    widgetObjectMetadataId: widget.objectMetadataUniversalIdentifier,
    fieldObjectMetadataId: field.objectMetadataUniversalIdentifier,
    fieldType: field.type,
  });

  if (isDefined(invalidReason)) {
    return buildPageLayoutFilterBindingValidationError(
      INVALID_BINDING_MESSAGES[invalidReason],
    );
  }

  return undefined;
};
