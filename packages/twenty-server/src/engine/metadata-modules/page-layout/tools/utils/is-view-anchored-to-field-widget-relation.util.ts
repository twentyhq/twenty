import { isCurrentRecordViewFilter, isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter.type';

export const isViewAnchoredToFieldWidgetRelation = ({
  viewId,
  relationFlatFieldMetadata,
  flatViewFilterMaps,
}: {
  viewId: string;
  relationFlatFieldMetadata: Pick<
    FlatFieldMetadata,
    'relationTargetFieldMetadataId'
  >;
  flatViewFilterMaps: Pick<
    FlatEntityMaps<FlatViewFilter>,
    'byUniversalIdentifier'
  >;
}): boolean =>
  isDefined(relationFlatFieldMetadata.relationTargetFieldMetadataId) &&
  Object.values(flatViewFilterMaps.byUniversalIdentifier).some(
    (viewFilter) =>
      isDefined(viewFilter) &&
      viewFilter.viewId === viewId &&
      isCurrentRecordViewFilter(viewFilter) &&
      (viewFilter.relationTargetFieldMetadataId ??
        viewFilter.fieldMetadataId) ===
        relationFlatFieldMetadata.relationTargetFieldMetadataId,
  );
