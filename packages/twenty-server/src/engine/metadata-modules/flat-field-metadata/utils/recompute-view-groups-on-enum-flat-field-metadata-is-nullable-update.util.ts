import { type FromTo } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { v7 } from 'uuid';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { findManyFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatViewGroup } from 'src/engine/metadata-modules/flat-view-group/types/flat-view-group.type';
import { type FlatViewGroupsToDeleteUpdateAndCreate } from 'src/engine/metadata-modules/flat-field-metadata/utils/recompute-view-groups-on-flat-field-metadata-options-update.util';
import { buildIsSameViewGroup } from 'src/engine/metadata-modules/flat-view-group/utils/build-is-same-view-group.util';
import { findFlatViewsByMainGroupByFieldMetadataId } from 'src/engine/metadata-modules/flat-view/utils/find-flat-views-by-main-group-by-field-metadata-id.util';
import { isFlatEntityActive } from 'src/engine/metadata-modules/overrides/utils/is-flat-entity-active.util';
import { replaceFlatEntities } from 'src/engine/metadata-modules/overrides/utils/replace-flat-entities.util';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { reduceFlatViewGroupsByViewUniversalIdentifier } from 'src/engine/metadata-modules/flat-view-group/utils/reduce-flat-view-groups-by-view-universal-identifier.util';

type RecomputeViewGroupsOnEnumFlatFieldMetadataIsNullableUpdateArgs = FromTo<
  FlatFieldMetadata,
  'flatFieldMetadata'
> & { workspaceCustomApplicationUniversalIdentifier: string } & Pick<
    AllFlatEntityMaps,
    'flatViewMaps' | 'flatViewGroupMaps'
  >;

export const recomputeViewGroupsOnEnumFlatFieldMetadataIsNullableUpdate = ({
  flatViewMaps,
  flatViewGroupMaps: allFlatViewGroups,
  fromFlatFieldMetadata,
  toFlatFieldMetadata,
  workspaceCustomApplicationUniversalIdentifier,
}: RecomputeViewGroupsOnEnumFlatFieldMetadataIsNullableUpdateArgs): FlatViewGroupsToDeleteUpdateAndCreate => {
  const flatViewGroupsToCreate: FlatViewGroup[] = [];
  const flatViewGroupsToDelete: FlatViewGroup[] = [];
  const flatViewsAffected = findFlatViewsByMainGroupByFieldMetadataId({
    flatViewMaps,
    fieldMetadataId: fromFlatFieldMetadata.id,
  });

  const flatViewGroups = findManyFlatEntityByIdInFlatEntityMapsOrThrow({
    flatEntityIds: flatViewsAffected.flatMap(
      (flatView) => flatView.viewGroupIds,
    ),
    flatEntityMaps: allFlatViewGroups,
  }).filter((flatViewGroup) =>
    isFlatEntityActive({
      metadataName: 'viewGroup',
      flatEntity: flatViewGroup,
    }),
  );
  const {
    flatViewGroupRecordByViewUniversalIdentifier,
    highestViewGroupPositionByViewUniversalIdentifier,
  } = reduceFlatViewGroupsByViewUniversalIdentifier({
    flatViewGroups: flatViewGroups.map((flatViewGroup) =>
      resolveEffectiveFlatEntity({
        metadataName: 'viewGroup',
        flatEntity: flatViewGroup,
      }),
    ),
  });

  for (const viewUniversalIdentifier in flatViewGroupRecordByViewUniversalIdentifier) {
    const flatViewGroupsForView = Object.values(
      flatViewGroupRecordByViewUniversalIdentifier[viewUniversalIdentifier],
    );

    const emptyValueFlatViewGroup = flatViewGroupsForView.find(
      (flatViewGroup) => flatViewGroup.fieldValue === '',
    );

    if (
      toFlatFieldMetadata.isNullable === true &&
      !isDefined(emptyValueFlatViewGroup)
    ) {
      const highestViewGroupPosition =
        highestViewGroupPositionByViewUniversalIdentifier[
          viewUniversalIdentifier
        ];
      const viewGroupId = v7();
      const createdAt = new Date().toISOString();

      const flatView = findFlatEntityByUniversalIdentifierOrThrow({
        flatEntityMaps: flatViewMaps,
        universalIdentifier: viewUniversalIdentifier,
      });

      flatViewGroupsToCreate.push({
        id: viewGroupId,
        universalIdentifier: viewGroupId,
        fieldValue: '',
        position: highestViewGroupPosition + 1,
        applicationUniversalIdentifier:
          toFlatFieldMetadata.applicationUniversalIdentifier,
        viewUniversalIdentifier,
        isVisible: true,
        workspaceId: toFlatFieldMetadata.workspaceId,
        createdAt,
        updatedAt: createdAt,
        deletedAt: null,
        isActive: true,
        overrides: null,
        viewId: flatView.id,
        applicationId: toFlatFieldMetadata.applicationId,
      });
    } else if (isDefined(emptyValueFlatViewGroup)) {
      flatViewGroupsToDelete.push(
        ...flatViewGroups.filter(({ id }) => id === emptyValueFlatViewGroup.id),
      );
    }
  }

  const { flatEntityToCreate, flatEntityToDelete, flatEntityToUpdate } =
    replaceFlatEntities({
      metadataName: 'viewGroup',
      flatEntitiesToRemove: flatViewGroupsToDelete,
      flatEntitiesToCreate: flatViewGroupsToCreate,
      flatEntityMaps: allFlatViewGroups,
      isSameElement: buildIsSameViewGroup({ flatViews: flatViewsAffected }),
      workspaceCustomApplicationUniversalIdentifier,
    });

  return {
    flatViewGroupsToCreate: flatEntityToCreate,
    flatViewGroupsToDelete: flatEntityToDelete,
    flatViewGroupsToUpdate: flatEntityToUpdate,
  };
};
