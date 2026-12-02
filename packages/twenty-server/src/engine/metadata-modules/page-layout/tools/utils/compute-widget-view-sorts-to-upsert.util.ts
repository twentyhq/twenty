import { SORTABLE_FIELD_METADATA_TYPES } from 'twenty-shared/constants';
import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { isFlatFieldMetadataOfType } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-type.util';
import { type UpdatePageLayoutWidgetViewInput } from 'src/engine/metadata-modules/page-layout/tools/schemas/update-page-layout-widget-view-input.schema';
import { type WidgetView } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-details.type';
import { buildInvalidViewDataException } from 'src/engine/metadata-modules/page-layout/tools/utils/build-invalid-view-data-exception.util';
import { findFieldMetadataNameById } from 'src/engine/metadata-modules/flat-field-metadata/utils/find-field-metadata-name-by-id.util';
import { findDuplicateValue } from 'src/engine/metadata-modules/page-layout/tools/utils/find-duplicate-value.util';
import { resolveWidgetViewFieldByNameOrThrow } from 'src/engine/metadata-modules/page-layout/tools/utils/resolve-widget-view-field-by-name-or-throw.util';
import { type UpsertViewWidgetViewSortInput } from 'src/engine/metadata-modules/view/dtos/inputs/upsert-view-widget-view-sort.input';

const isWidgetViewSortableField = (flatFieldMetadata: FlatFieldMetadata) =>
  SORTABLE_FIELD_METADATA_TYPES.includes(flatFieldMetadata.type) ||
  (isFlatFieldMetadataOfType(flatFieldMetadata, FieldMetadataType.RELATION) &&
    flatFieldMetadata.settings?.relationType === RelationType.MANY_TO_ONE);

export const computeWidgetViewSortsToUpsert = ({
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
  const upsertSorts = sorts.map(
    ({ fieldName, direction, subFieldName, relationTargetFieldName }) => {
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
      const existingSort = viewSorts[existingPosition];
      if (
        (subFieldName !== undefined &&
          subFieldName !== (existingSort?.subFieldName ?? null)) ||
        (relationTargetFieldName !== undefined &&
          relationTargetFieldName !==
            findFieldMetadataNameById({
              fieldMetadataId: existingSort?.relationTargetFieldMetadataId,
              flatFieldMetadataMaps,
            }))
      ) {
        throw buildInvalidViewDataException(
          'Create or change lookup or subfield sort targets in Edit Layout.',
        );
      }
      const position = existingPosition === -1 ? Infinity : existingPosition;
      if (position < previousPosition) {
        throw buildInvalidViewDataException(
          'Existing sorts retain their priority and new sorts go last. To reorder basic sorts, send sorts [] first, then the list in the new order. Reorder lookup or subfield sorts in Edit Layout.',
        );
      }
      previousPosition = position;
      return {
        ...(isDefined(existingSort) && { id: existingSort.id }),
        fieldMetadataId: flatFieldMetadata.id,
        direction,
      };
    },
  );

  const retainedSortIds = new Set(upsertSorts.map((sort) => sort.id));
  if (
    viewSorts.some(
      (sort) =>
        (isDefined(sort.relationTargetFieldMetadataId) ||
          isDefined(sort.subFieldName)) &&
        !retainedSortIds.has(sort.id),
    )
  ) {
    throw buildInvalidViewDataException(
      'This would remove a lookup or subfield sort. Edit its sorts in Edit Layout to preserve their targets.',
    );
  }
  return upsertSorts;
};
