import { SORTABLE_FIELD_METADATA_TYPES } from 'twenty-shared/constants';
import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { isFlatFieldMetadataOfType } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-type.util';
import { type UpdatePageLayoutWidgetViewInput } from 'src/engine/metadata-modules/page-layout/tools/schemas/update-page-layout-widget-view-input.schema';
import { type WidgetView } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-details.type';
import { buildInvalidViewDataException } from 'src/engine/metadata-modules/page-layout/tools/utils/build-invalid-view-data-exception.util';
import { findDuplicateValue } from 'src/engine/metadata-modules/page-layout/tools/utils/find-duplicate-value.util';
import { resolveWidgetViewFieldByNameOrThrow } from 'src/engine/metadata-modules/page-layout/tools/utils/resolve-widget-view-field-by-name-or-throw.util';
import { type UpsertViewWidgetViewSortInput } from 'src/engine/metadata-modules/view/dtos/inputs/upsert-view-widget-view-sort.input';

const isWidgetViewSortableField = (flatFieldMetadata: FlatFieldMetadata) =>
  SORTABLE_FIELD_METADATA_TYPES.includes(flatFieldMetadata.type) ||
  (isFlatFieldMetadataOfType(flatFieldMetadata, FieldMetadataType.RELATION) &&
    flatFieldMetadata.settings?.relationType === RelationType.MANY_TO_ONE);

export const computeWidgetViewSortsUpsert = ({
  sorts,
  view,
  flatFieldMetadataMaps,
}: {
  sorts: NonNullable<UpdatePageLayoutWidgetViewInput['sorts']>;
  view: Pick<WidgetView, 'objectMetadata' | 'viewSorts'>;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}): UpsertViewWidgetViewSortInput[] => {
  const viewSorts = view.viewSorts ?? [];
  const duplicateFieldName = findDuplicateValue(
    sorts.map(({ fieldName }) => fieldName),
  );

  if (isDefined(duplicateFieldName)) {
    throw buildInvalidViewDataException(
      `Field "${duplicateFieldName}" is listed twice in sorts.`,
    );
  }

  let previousPosition = -1;
  return sorts.map(({ fieldName, direction }) => {
    const flatFieldMetadata = resolveWidgetViewFieldByNameOrThrow({
      fieldName,
      flatObjectMetadata: view.objectMetadata,
      flatFieldMetadataMaps,
    });

    if (!isWidgetViewSortableField(flatFieldMetadata)) {
      throw buildInvalidViewDataException(
        `Field "${fieldName}" (${flatFieldMetadata.type}) cannot be sorted on.`,
      );
    }

    const existingPosition = viewSorts.findIndex(
      (sort) => sort.fieldMetadataId === flatFieldMetadata.id,
    );
    const position = existingPosition === -1 ? Infinity : existingPosition;
    if (position < previousPosition) {
      throw buildInvalidViewDataException(
        'Existing sorts retain their priority and new sorts go last. To reorder, send sorts [] first, then the list in the new order.',
      );
    }
    previousPosition = position;
    return {
      ...(existingPosition !== -1 && { id: viewSorts[existingPosition].id }),
      fieldMetadataId: flatFieldMetadata.id,
      direction,
    };
  });
};
