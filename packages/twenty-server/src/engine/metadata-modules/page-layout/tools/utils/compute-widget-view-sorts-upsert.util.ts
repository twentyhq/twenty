import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { isFlatFieldMetadataOfType } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-type.util';
import { WIDGET_VIEW_SORTABLE_FIELD_METADATA_TYPES } from 'src/engine/metadata-modules/page-layout/tools/constants/widget-view-sortable-field-metadata-types.constant';
import { type UpdatePageLayoutWidgetViewInput } from 'src/engine/metadata-modules/page-layout/tools/types/update-page-layout-widget-view-input.type';
import { type WidgetViewSnapshot } from 'src/engine/metadata-modules/page-layout/tools/types/widget-view-snapshot.type';
import { buildInvalidViewDataException } from 'src/engine/metadata-modules/page-layout/tools/utils/build-invalid-view-data-exception.util';
import { findDuplicateValue } from 'src/engine/metadata-modules/page-layout/tools/utils/find-duplicate-value.util';
import { resolveWidgetViewFieldByNameOrThrow } from 'src/engine/metadata-modules/page-layout/tools/utils/resolve-widget-view-field-by-name-or-throw.util';
import { type UpsertViewWidgetViewSortInput } from 'src/engine/metadata-modules/view/dtos/inputs/upsert-view-widget-view-sort.input';

const isWidgetViewSortableField = (flatFieldMetadata: FlatFieldMetadata) =>
  WIDGET_VIEW_SORTABLE_FIELD_METADATA_TYPES.includes(flatFieldMetadata.type) ||
  (isFlatFieldMetadataOfType(flatFieldMetadata, FieldMetadataType.RELATION) &&
    flatFieldMetadata.settings?.relationType === RelationType.MANY_TO_ONE);

export const computeWidgetViewSortsUpsert = ({
  sorts,
  snapshot,
  flatFieldMetadataMaps,
}: {
  sorts: NonNullable<UpdatePageLayoutWidgetViewInput['sorts']>;
  snapshot: WidgetViewSnapshot;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}): UpsertViewWidgetViewSortInput[] => {
  const duplicateFieldName = findDuplicateValue(
    sorts.map(({ fieldName }) => fieldName),
  );

  if (isDefined(duplicateFieldName)) {
    throw buildInvalidViewDataException(
      `Field "${duplicateFieldName}" is listed twice in sorts.`,
    );
  }

  const resolvedSorts = sorts.map(({ fieldName, direction }) => {
    const flatFieldMetadata = resolveWidgetViewFieldByNameOrThrow({
      fieldName,
      flatObjectMetadata: snapshot.flatObjectMetadata,
      flatFieldMetadataMaps,
    });

    if (!isWidgetViewSortableField(flatFieldMetadata)) {
      throw buildInvalidViewDataException(
        `Field "${fieldName}" (${flatFieldMetadata.type}) cannot be sorted on.`,
      );
    }

    const existingIndex = snapshot.viewSorts.findIndex(
      (viewSort) => viewSort.fieldMetadataId === flatFieldMetadata.id,
    );

    return {
      existingViewSort: snapshot.viewSorts[existingIndex],
      existingIndex,
      fieldMetadataId: flatFieldMetadata.id,
      direction,
    };
  });

  const isPriorityKept = resolvedSorts.every((resolvedSort, index) => {
    const previousSort = resolvedSorts[index - 1];

    return (
      !isDefined(previousSort) ||
      !isDefined(resolvedSort.existingViewSort) ||
      (isDefined(previousSort.existingViewSort) &&
        previousSort.existingIndex < resolvedSort.existingIndex)
    );
  });

  if (!isPriorityKept) {
    throw buildInvalidViewDataException(
      'Sorts apply in the order they were created: existing sorts keep their priority and new sorts go after them. To change the priority, send sorts [] first, then the complete list in the new order.',
    );
  }

  return resolvedSorts.map(
    ({ existingViewSort, fieldMetadataId, direction }) => ({
      ...(isDefined(existingViewSort) && { id: existingViewSort.id }),
      fieldMetadataId,
      direction,
    }),
  );
};
