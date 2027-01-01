import { t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type FlatEntityToCreateDeleteUpdate } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-to-create-delete-update.type';
import { fromUpdateViewGroupInputToFlatViewGroupToUpdateOrThrow } from 'src/engine/metadata-modules/flat-view-group/utils/from-update-view-group-input-to-flat-view-group-to-update-or-throw.util';
import {
  type CompleteViewChildrenMaps,
  type CompleteViewGroupSpec,
} from 'src/engine/metadata-modules/flat-view/types/complete-view-children.type';
import { findViewChildren } from 'src/engine/metadata-modules/flat-view/utils/find-view-children.util';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import {
  ViewException,
  ViewExceptionCode,
} from 'src/engine/metadata-modules/view/exceptions/view.exception';

// Listed groups are shown in the given order; the others are hidden after them
export const buildViewGroupFlatOperationsOrThrow = ({
  viewId,
  flatApplication,
  viewGroups,
  viewGroupOperations,
  flatViewGroupMaps,
}: {
  viewId: string;
  flatApplication: Pick<FlatApplication, 'universalIdentifier'>;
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
  // Changing the grouping field deactivates or reactivates the application's groups
  const pendingUpdateByUniversalIdentifier = new Map(
    viewGroupOperations.flatEntityToUpdate.map((flatViewGroup) => [
      flatViewGroup.universalIdentifier,
      flatViewGroup,
    ]),
  );
  const updatedFlatViewGroupMaps = {
    ...flatViewGroupMaps,
    byUniversalIdentifier: Object.fromEntries(
      Object.values(flatViewGroupMaps.byUniversalIdentifier)
        .filter(isDefined)
        .map((flatViewGroup) => [
          flatViewGroup.universalIdentifier,
          {
            ...flatViewGroup,
            ...pendingUpdateByUniversalIdentifier.get(
              flatViewGroup.universalIdentifier,
            ),
          },
        ]),
    ),
  };
  const existingFlatViewGroups = findViewChildren({
    metadataName: 'viewGroup',
    flatEntityMaps: updatedFlatViewGroupMaps,
    viewId,
  })
    .filter(
      ({ universalIdentifier }) =>
        !deletedUniversalIdentifiers.has(universalIdentifier),
    )
    .map((flatEntity) =>
      resolveEffectiveFlatEntity({ metadataName: 'viewGroup', flatEntity }),
    );
  const existingUniversalIdentifiers = new Set(
    existingFlatViewGroups.map(
      ({ universalIdentifier }) => universalIdentifier,
    ),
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
      ...viewGroupOperations.flatEntityToUpdate.filter(
        ({ universalIdentifier }) =>
          !existingUniversalIdentifiers.has(universalIdentifier),
      ),
      ...existingFlatViewGroups.map((flatViewGroup) =>
        fromUpdateViewGroupInputToFlatViewGroupToUpdateOrThrow({
          updateViewGroupInput: {
            id: flatViewGroup.id,
            update: getNextState({
              fieldValue: flatViewGroup.fieldValue,
              currentPosition: flatViewGroup.position,
            }),
          },
          flatViewGroupMaps: updatedFlatViewGroupMaps,
          callerApplicationUniversalIdentifier:
            flatApplication.universalIdentifier,
          workspaceCustomApplicationUniversalIdentifier:
            flatApplication.universalIdentifier,
        }),
      ),
    ],
    flatEntityToDelete: viewGroupOperations.flatEntityToDelete,
  };
};
