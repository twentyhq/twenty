import { isDefined } from 'twenty-shared/utils';

import { type MetadataUniversalFlatEntityAndRelatedUniversalFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/metadata-related-types.type';
import { isFlatEntityActive } from 'src/engine/metadata-modules/overrides/utils/is-flat-entity-active.util';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { deleteUniversalFlatEntityFromUniversalFlatEntityAndRelatedEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/delete-universal-flat-entity-from-universal-flat-entity-and-related-entity-maps-through-mutation-or-throw.util';

// Grouping an application's view creates workspace groups, which may be customized, so they win over the declared ones
export const skipViewGroupsHeldByWorkspaceThroughMutation = ({
  existingFlatViewGroupMaps,
  toAllUniversalFlatEntityMapsToMutate,
}: {
  existingFlatViewGroupMaps: MetadataUniversalFlatEntityMaps<'viewGroup'>;
  toAllUniversalFlatEntityMapsToMutate: MetadataUniversalFlatEntityAndRelatedUniversalFlatEntityMaps<'viewGroup'>;
}): void => {
  const activeFlatViewGroups = Object.values(
    existingFlatViewGroupMaps.byUniversalIdentifier,
  )
    .filter(isDefined)
    .filter((flatEntity) =>
      isFlatEntityActive({ metadataName: 'viewGroup', flatEntity }),
    );

  const declaredFlatViewGroups = Object.values(
    toAllUniversalFlatEntityMapsToMutate.flatViewGroupMaps
      .byUniversalIdentifier,
  ).filter(isDefined);

  for (const declaredFlatViewGroup of declaredFlatViewGroups) {
    const existingFlatViewGroup =
      existingFlatViewGroupMaps.byUniversalIdentifier[
        declaredFlatViewGroup.universalIdentifier
      ];
    const isInactiveInWorkspace =
      isDefined(existingFlatViewGroup) &&
      !activeFlatViewGroups.includes(existingFlatViewGroup);
    const isHeldByWorkspace = activeFlatViewGroups.some(
      (flatViewGroup) =>
        flatViewGroup.applicationUniversalIdentifier !==
          declaredFlatViewGroup.applicationUniversalIdentifier &&
        flatViewGroup.viewUniversalIdentifier ===
          declaredFlatViewGroup.viewUniversalIdentifier &&
        flatViewGroup.fieldValue === declaredFlatViewGroup.fieldValue,
    );

    if (isHeldByWorkspace && !isInactiveInWorkspace) {
      deleteUniversalFlatEntityFromUniversalFlatEntityAndRelatedEntityMapsThroughMutationOrThrow(
        {
          metadataName: 'viewGroup',
          universalFlatEntity: declaredFlatViewGroup,
          universalFlatEntityAndRelatedMapsToMutate:
            toAllUniversalFlatEntityMapsToMutate,
        },
      );
    }
  }
};
