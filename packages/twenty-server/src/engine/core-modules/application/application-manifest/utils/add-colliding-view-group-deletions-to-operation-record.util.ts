import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityOperationRecordByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { type FlatViewGroupMaps } from 'src/engine/metadata-modules/flat-view-group/types/flat-view-group-maps.type';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';

// Grouping a view generates its groups under random identifiers, so a manifest declaring the same values
// must take those rows over: an additive sync, or one from another application, would keep both.
export const addCollidingViewGroupDeletionsToOperationRecord = ({
  allFlatEntityOperationRecordByMetadataName,
  existingFlatViewGroupMaps,
  toFlatViewGroupMaps,
}: {
  allFlatEntityOperationRecordByMetadataName: AllFlatEntityOperationRecordByMetadataName;
  existingFlatViewGroupMaps: Pick<FlatViewGroupMaps, 'byUniversalIdentifier'>;
  toFlatViewGroupMaps: Pick<
    MetadataUniversalFlatEntityMaps<'viewGroup'>,
    'byUniversalIdentifier'
  >;
}): AllFlatEntityOperationRecordByMetadataName => {
  const declaredFieldValuesByViewUniversalIdentifier = new Map<
    string,
    Set<string>
  >();

  for (const { viewUniversalIdentifier, fieldValue } of Object.values(
    toFlatViewGroupMaps.byUniversalIdentifier,
  ).filter(isDefined)) {
    const declaredFieldValues =
      declaredFieldValuesByViewUniversalIdentifier.get(
        viewUniversalIdentifier,
      ) ?? new Set<string>();

    declaredFieldValues.add(fieldValue);
    declaredFieldValuesByViewUniversalIdentifier.set(
      viewUniversalIdentifier,
      declaredFieldValues,
    );
  }

  const collidingFlatViewGroups = Object.values(
    existingFlatViewGroupMaps.byUniversalIdentifier,
  )
    .filter(isDefined)
    .filter(
      ({ universalIdentifier, viewUniversalIdentifier, fieldValue }) =>
        !isDefined(
          toFlatViewGroupMaps.byUniversalIdentifier[universalIdentifier],
        ) &&
        declaredFieldValuesByViewUniversalIdentifier
          .get(viewUniversalIdentifier)
          ?.has(fieldValue) === true,
    );

  if (collidingFlatViewGroups.length === 0) {
    return allFlatEntityOperationRecordByMetadataName;
  }

  const viewGroupOperationRecord =
    allFlatEntityOperationRecordByMetadataName.viewGroup;

  return {
    ...allFlatEntityOperationRecordByMetadataName,
    viewGroup: {
      flatEntityToCreate: viewGroupOperationRecord?.flatEntityToCreate ?? {},
      flatEntityToUpdate: viewGroupOperationRecord?.flatEntityToUpdate ?? {},
      flatEntityToDelete: {
        ...viewGroupOperationRecord?.flatEntityToDelete,
        ...Object.fromEntries(
          collidingFlatViewGroups.map((flatViewGroup) => [
            flatViewGroup.universalIdentifier,
            flatViewGroup,
          ]),
        ),
      },
    },
  };
};
