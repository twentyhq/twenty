import { isDefined } from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type FlatEntityToCreateDeleteUpdate } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-to-create-delete-update.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { fromCreateViewSortInputToFlatViewSortToCreate } from 'src/engine/metadata-modules/flat-view-sort/utils/from-create-view-sort-input-to-flat-view-sort-to-create.util';
import { fromUpdateViewSortInputToFlatViewSortToUpdateOrThrow } from 'src/engine/metadata-modules/flat-view-sort/utils/from-update-view-sort-input-to-flat-view-sort-to-update-or-throw.util';
import {
  type CompleteViewChildrenMaps,
  type CompleteViewSortSpec,
} from 'src/engine/metadata-modules/flat-view/types/complete-view-children.type';
import { findViewChildren } from 'src/engine/metadata-modules/flat-view/utils/find-view-children.util';
import { takeFirstMatch } from 'src/engine/metadata-modules/flat-view/utils/take-first-match.util';

export const buildViewSortFlatOperations = ({
  viewId,
  flatApplication,
  sorts,
  flatFieldMetadataMaps,
  flatViewMaps,
  flatViewSortMaps,
}: {
  viewId: string;
  flatApplication: FlatApplication;
  sorts: CompleteViewSortSpec[];
} & CompleteViewChildrenMaps): FlatEntityToCreateDeleteUpdate<'viewSort'> => {
  const unmatchedFlatViewSorts = findViewChildren(flatViewSortMaps, viewId);
  // The view cache lists sorts by creation, which is their priority
  const existingFlatViewSortIds =
    findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: viewId,
      flatEntityMaps: flatViewMaps,
    })?.viewSortIds ?? [];
  let lastKeptExistingSortIndex = -1;
  let isRecreatingRemainingSorts = false;
  // Priority follows createdAt, so sorts created together get distinct, ordered timestamps
  const creationTime = Date.now();

  const operations: FlatEntityToCreateDeleteUpdate<'viewSort'> = {
    flatEntityToCreate: [],
    flatEntityToUpdate: [],
    flatEntityToDelete: [],
  };

  for (const sort of sorts) {
    const existingFlatViewSort = isRecreatingRemainingSorts
      ? undefined
      : takeFirstMatch(
          unmatchedFlatViewSorts,
          ({ fieldMetadataId }) => fieldMetadataId === sort.fieldMetadataId,
        );
    const existingSortIndex = isDefined(existingFlatViewSort)
      ? existingFlatViewSortIds.indexOf(existingFlatViewSort.id)
      : -1;

    // Priority cannot be edited, so from the first sort out of order on, sorts are recreated
    if (
      isDefined(existingFlatViewSort) &&
      existingSortIndex > lastKeptExistingSortIndex
    ) {
      lastKeptExistingSortIndex = existingSortIndex;
      operations.flatEntityToUpdate.push(
        fromUpdateViewSortInputToFlatViewSortToUpdateOrThrow({
          updateViewSortInput: {
            id: existingFlatViewSort.id,
            update: {
              direction: sort.direction,
              subFieldName: sort.subFieldName ?? null,
              relationTargetFieldMetadataId:
                sort.relationTargetFieldMetadataId ?? null,
            },
          },
          flatViewSortMaps,
          flatFieldMetadataMaps,
        }),
      );

      continue;
    }

    if (isDefined(existingFlatViewSort)) {
      unmatchedFlatViewSorts.push(existingFlatViewSort);
    }
    isRecreatingRemainingSorts = true;

    const createdAt = new Date(
      creationTime + operations.flatEntityToCreate.length,
    ).toISOString();

    operations.flatEntityToCreate.push({
      ...fromCreateViewSortInputToFlatViewSortToCreate({
        createViewSortInput: {
          viewId,
          fieldMetadataId: sort.fieldMetadataId,
          direction: sort.direction,
          subFieldName: sort.subFieldName,
          relationTargetFieldMetadataId: sort.relationTargetFieldMetadataId,
        },
        flatApplication,
        flatFieldMetadataMaps,
        flatViewMaps,
      }),
      createdAt,
      updatedAt: createdAt,
    });
  }

  operations.flatEntityToDelete = unmatchedFlatViewSorts;

  return operations;
};

// Listed groups are shown in the given order; the others are hidden after them
