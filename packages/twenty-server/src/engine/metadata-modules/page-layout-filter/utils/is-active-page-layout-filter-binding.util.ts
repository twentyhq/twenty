import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatPageLayoutFilterBinding } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/types/flat-page-layout-filter-binding.type';
import { getPageLayoutFilterBindingInvalidReason } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/utils/get-page-layout-filter-binding-invalid-reason.util';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';

export const isActivePageLayoutFilterBinding = ({
  binding,
  pageLayoutId,
  flatPageLayoutWidgetMaps,
  flatPageLayoutTabMaps,
  flatFieldMetadataMaps,
}: {
  binding: Pick<
    FlatPageLayoutFilterBinding,
    'pageLayoutWidgetId' | 'fieldMetadataId'
  >;
  pageLayoutId: string;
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

  if (
    !isDefined(rawWidget) ||
    isDefined(rawWidget.deletedAt) ||
    !isDefined(field) ||
    !resolveEffectiveFlatEntityProperty({
      metadataName: 'fieldMetadata',
      flatEntity: field,
      property: 'isActive',
    })
  ) {
    return false;
  }

  const widget = resolveEffectiveFlatEntity({
    metadataName: 'pageLayoutWidget',
    flatEntity: rawWidget,
  });
  const rawTab = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: widget.pageLayoutTabId,
    flatEntityMaps: flatPageLayoutTabMaps,
  });

  if (!widget.isActive || !isDefined(rawTab) || isDefined(rawTab.deletedAt)) {
    return false;
  }

  const tab = resolveEffectiveFlatEntity({
    metadataName: 'pageLayoutTab',
    flatEntity: rawTab,
  });

  return (
    tab.isActive &&
    !isDefined(
      getPageLayoutFilterBindingInvalidReason({
        filterPageLayoutId: pageLayoutId,
        widgetPageLayoutId: tab.pageLayoutId,
        widgetType: widget.type,
        widgetObjectMetadataId: widget.objectMetadataId,
        fieldObjectMetadataId: field.objectMetadataId,
        fieldType: field.type,
      }),
    )
  );
};
