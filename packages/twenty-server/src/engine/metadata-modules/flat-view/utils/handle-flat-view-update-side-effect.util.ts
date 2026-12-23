import { type FromTo } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { findManyFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { computeFlatViewGroupsOnViewCreate } from 'src/engine/metadata-modules/flat-view-group/utils/compute-flat-view-groups-on-view-create.util';
import { buildIsSameViewGroup } from 'src/engine/metadata-modules/flat-view-group/utils/build-is-same-view-group.util';
import { type FlatViewGroup } from 'src/engine/metadata-modules/flat-view-group/types/flat-view-group.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { isFlatEntityActive } from 'src/engine/metadata-modules/overrides/utils/is-flat-entity-active.util';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';
import { replaceFlatEntities } from 'src/engine/metadata-modules/overrides/utils/replace-flat-entities.util';
import { type UniversalFlatViewGroup } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-group.type';

export type FlatViewUpdateSideEffects = {
  flatViewGroupsToCreate: UniversalFlatViewGroup[];
  flatViewGroupsToDelete: FlatViewGroup[];
  flatViewGroupsToUpdate: FlatViewGroup[];
};

type HandleFlatViewUpdateSideEffectArgs = FromTo<FlatView, 'flatView'> & {
  workspaceCustomApplicationUniversalIdentifier: string;
} & Pick<
    AllFlatEntityMaps,
    | 'flatViewGroupMaps'
    | 'flatFieldMetadataMaps'
    | 'flatFieldMetadataOptionMaps'
  >;

export const handleFlatViewUpdateSideEffect = ({
  fromFlatView,
  toFlatView,
  flatViewGroupMaps,
  flatFieldMetadataMaps,
  flatFieldMetadataOptionMaps,
  workspaceCustomApplicationUniversalIdentifier,
}: HandleFlatViewUpdateSideEffectArgs): FlatViewUpdateSideEffects => {
  const [previousMainGroupByFieldMetadataId, newMainGroupByFieldMetadataId] = [
    fromFlatView,
    toFlatView,
  ].map((flatView) =>
    resolveEffectiveFlatEntityProperty({
      metadataName: 'view',
      flatEntity: flatView,
      property: 'mainGroupByFieldMetadataId',
    }),
  );

  if (previousMainGroupByFieldMetadataId === newMainGroupByFieldMetadataId) {
    return {
      flatViewGroupsToCreate: [],
      flatViewGroupsToDelete: [],
      flatViewGroupsToUpdate: [],
    };
  }

  const newFlatViewGroups = isDefined(newMainGroupByFieldMetadataId)
    ? computeFlatViewGroupsOnViewCreate({
        flatViewToCreateUniversalIdentifier: toFlatView.universalIdentifier,
        mainGroupByFieldMetadataId: newMainGroupByFieldMetadataId,
        flatFieldMetadataMaps,
        flatFieldMetadataOptionMaps,
      })
    : [];

  const { flatEntityToCreate, flatEntityToDelete, flatEntityToUpdate } =
    replaceFlatEntities({
      metadataName: 'viewGroup',
      flatEntitiesToRemove: findManyFlatEntityByIdInFlatEntityMapsOrThrow({
        flatEntityIds: fromFlatView.viewGroupIds,
        flatEntityMaps: flatViewGroupMaps,
      }).filter((flatViewGroup) =>
        isFlatEntityActive({
          metadataName: 'viewGroup',
          flatEntity: flatViewGroup,
        }),
      ),
      flatEntitiesToCreate: newFlatViewGroups,
      flatEntityMaps: flatViewGroupMaps,
      isSameElement: buildIsSameViewGroup({ flatViews: [toFlatView] }),
      workspaceCustomApplicationUniversalIdentifier,
    });

  return {
    flatViewGroupsToCreate: flatEntityToCreate,
    flatViewGroupsToDelete: flatEntityToDelete,
    flatViewGroupsToUpdate: flatEntityToUpdate,
  };
};
