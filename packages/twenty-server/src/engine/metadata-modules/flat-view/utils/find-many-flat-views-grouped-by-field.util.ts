import { isDefined } from 'twenty-shared/utils';

import { type FlatViewMaps } from 'src/engine/metadata-modules/flat-view/types/flat-view-maps.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';

export const findManyFlatViewsGroupedByField = ({
  flatViewMaps,
  fieldMetadataId,
}: {
  flatViewMaps: FlatViewMaps;
  fieldMetadataId: string;
}): FlatView[] =>
  Object.values(flatViewMaps.byUniversalIdentifier)
    .filter(isDefined)
    .filter(
      (flatView) =>
        resolveEffectiveFlatEntityProperty({
          metadataName: 'view',
          flatEntity: flatView,
          property: 'mainGroupByFieldMetadataId',
        }) === fieldMetadataId,
    );
