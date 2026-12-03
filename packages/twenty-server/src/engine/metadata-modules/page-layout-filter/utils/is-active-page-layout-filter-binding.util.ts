import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatPageLayoutFilterBinding } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/types/flat-page-layout-filter-binding.type';
import { getPageLayoutFilterBindingValidationMessage } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/utils/get-page-layout-filter-binding-validation-message.util';
import { type FlatPageLayoutFilter } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter.type';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';

export const isActivePageLayoutFilterBinding = ({
  binding,
  filter,
  flatPageLayoutWidgetMaps,
  flatPageLayoutTabMaps,
  flatFieldMetadataMaps,
}: {
  binding: Pick<
    FlatPageLayoutFilterBinding,
    'pageLayoutWidgetId' | 'fieldMetadataId'
  >;
  filter: Pick<FlatPageLayoutFilter, 'pageLayoutId' | 'type'>;
} & Pick<
  AllFlatEntityMaps,
  'flatPageLayoutWidgetMaps' | 'flatPageLayoutTabMaps' | 'flatFieldMetadataMaps'
>): boolean => {
  const rawWidget = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: binding.pageLayoutWidgetId,
    flatEntityMaps: flatPageLayoutWidgetMaps,
  });
  const field = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: binding.fieldMetadataId,
    flatEntityMaps: flatFieldMetadataMaps,
  });

  const widget = isDefined(rawWidget)
    ? resolveEffectiveFlatEntity({
        metadataName: 'pageLayoutWidget',
        flatEntity: rawWidget,
      })
    : undefined;
  const rawTab = isDefined(widget)
    ? findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: widget.pageLayoutTabId,
        flatEntityMaps: flatPageLayoutTabMaps,
      })
    : undefined;
  const tab = isDefined(rawTab)
    ? resolveEffectiveFlatEntity({
        metadataName: 'pageLayoutTab',
        flatEntity: rawTab,
      })
    : undefined;

  return !isDefined(
    getPageLayoutFilterBindingValidationMessage({
      filter,
      widget,
      tab,
      field: isDefined(field)
        ? {
            objectMetadataId: field.objectMetadataId,
            type: field.type,
            isActive: resolveEffectiveFlatEntityProperty({
              metadataName: 'fieldMetadata',
              flatEntity: field,
              property: 'isActive',
            }),
          }
        : undefined,
    }),
  );
};
