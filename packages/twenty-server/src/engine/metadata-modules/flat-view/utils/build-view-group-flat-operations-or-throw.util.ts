import { t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityToCreateDeleteUpdate } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-to-create-delete-update.type';
import { fromUpdateViewGroupInputToFlatViewGroupToUpdateOrThrow } from 'src/engine/metadata-modules/flat-view-group/utils/from-update-view-group-input-to-flat-view-group-to-update-or-throw.util';
import {
  type CompleteViewChildrenMaps,
  type CompleteViewGroupSpec,
} from 'src/engine/metadata-modules/flat-view/types/complete-view-children.type';
import { findViewChildren } from 'src/engine/metadata-modules/flat-view/utils/find-view-children.util';
import {
  ViewException,
  ViewExceptionCode,
} from 'src/engine/metadata-modules/view/exceptions/view.exception';

// Listed groups are shown in the given order; the others are hidden after them
export const buildViewGroupFlatOperationsOrThrow = ({
  viewId,
  viewGroups,
  viewGroupOperations,
  flatViewGroupMaps,
}: {
  viewId: string;
  viewGroups: CompleteViewGroupSpec[];
  viewGroupOperations: FlatEntityToCreateDeleteUpdate<'viewGroup'>;
} & Pick<
  CompleteViewChildrenMaps,
  'flatViewGroupMaps'
>): FlatEntityToCreateDeleteUpdate<'viewGroup'> => {
  const deletedUniversalIdentifiers = new Set(
    viewGroupOperations.flatEntityToDelete.map(
      ({ universalIdentifier }) => universalIdentifier,
    ),
  );
  const existingFlatViewGroups = findViewChildren({
    flatEntityMaps: flatViewGroupMaps,
    viewId,
  }).filter(
    ({ universalIdentifier }) =>
      !deletedUniversalIdentifiers.has(universalIdentifier),
  );
  const createdFlatViewGroups = viewGroupOperations.flatEntityToCreate;

  const availableFieldValues = [
    ...existingFlatViewGroups,
    ...createdFlatViewGroups,
  ].map(({ fieldValue }) => fieldValue);

  if (availableFieldValues.length === 0) {
    throw new ViewException(
      t`groups needs a view grouped by a field (mainGroupByFieldName)`,
      ViewExceptionCode.INVALID_VIEW_DATA,
    );
  }

  const unknownViewGroup = viewGroups.find(
    ({ fieldValue }) => !availableFieldValues.includes(fieldValue),
  );

  if (isDefined(unknownViewGroup)) {
    const unknownFieldValue = unknownViewGroup.fieldValue;
    const availableFieldValueList = availableFieldValues
      .map((fieldValue) => `"${fieldValue}"`)
      .join(', ');

    throw new ViewException(
      t`View group "${unknownFieldValue}" does not exist. Available values: ${availableFieldValueList}`,
      ViewExceptionCode.INVALID_VIEW_DATA,
    );
  }

  const listedFieldValues = viewGroups.map(({ fieldValue }) => fieldValue);
  const getNextState = ({
    fieldValue,
    currentPosition,
  }: {
    fieldValue: string;
    currentPosition: number;
  }) => {
    const listedIndex = listedFieldValues.indexOf(fieldValue);

    if (listedIndex === -1) {
      return {
        isVisible: false,
        position: listedFieldValues.length + currentPosition,
      };
    }

    return {
      isVisible: viewGroups[listedIndex].isVisible,
      position: listedIndex,
    };
  };

  return {
    flatEntityToCreate: createdFlatViewGroups.map((flatViewGroup) => ({
      ...flatViewGroup,
      ...getNextState({
        fieldValue: flatViewGroup.fieldValue,
        currentPosition: flatViewGroup.position,
      }),
    })),
    flatEntityToUpdate: [
      ...viewGroupOperations.flatEntityToUpdate,
      ...existingFlatViewGroups.map((flatViewGroup) =>
        fromUpdateViewGroupInputToFlatViewGroupToUpdateOrThrow({
          updateViewGroupInput: {
            id: flatViewGroup.id,
            update: getNextState({
              fieldValue: flatViewGroup.fieldValue,
              currentPosition: flatViewGroup.position,
            }),
          },
          flatViewGroupMaps,
        }),
      ),
    ],
    flatEntityToDelete: viewGroupOperations.flatEntityToDelete,
  };
};
