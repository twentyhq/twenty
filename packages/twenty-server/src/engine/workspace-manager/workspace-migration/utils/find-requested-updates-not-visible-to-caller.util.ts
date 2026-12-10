import {
  ALL_METADATA_NAME,
  type AllMetadataName,
} from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type AllFlatEntityOperationRecordByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { buildPrivatableEntityNotFoundFailure } from 'src/engine/permissions/metadata-permissions/utils/build-privatable-entity-not-found-failure.util';
import { isUniversalFlatEntityVisibleToCaller } from 'src/engine/permissions/metadata-permissions/utils/is-universal-flat-entity-visible-to-caller.util';
import { type WorkspaceMigrationRelatedFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-flat-entity-maps.service';
import { type FailedFlatEntityValidation } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { type WorkspaceMigrationActionType } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

export const findRequestedUpdatesNotVisibleToCaller = ({
  allFlatEntityOperationRecordByMetadataName,
  allRelatedFlatEntityMaps,
  authContext,
}: {
  allFlatEntityOperationRecordByMetadataName: AllFlatEntityOperationRecordByMetadataName;
  allRelatedFlatEntityMaps: WorkspaceMigrationRelatedFlatEntityMaps;
  authContext: WorkspaceAuthContext | undefined;
}): FailedFlatEntityValidation<
  AllMetadataName,
  WorkspaceMigrationActionType
>[] =>
  Object.values(ALL_METADATA_NAME).flatMap((metadataName) => {
    const existingFlatEntityMaps =
      allRelatedFlatEntityMaps[getMetadataFlatEntityMapsKey(metadataName)];

    return Object.values(
      allFlatEntityOperationRecordByMetadataName[metadataName]
        ?.flatEntityToUpdate ?? {},
    )
      .filter(isDefined)
      .filter(
        (flatEntityToUpdate) =>
          ![
            existingFlatEntityMaps?.byUniversalIdentifier[
              flatEntityToUpdate.universalIdentifier
            ],
            flatEntityToUpdate,
          ]
            .filter(isDefined)
            .every((universalFlatEntity) =>
              isUniversalFlatEntityVisibleToCaller({
                metadataName,
                universalFlatEntity,
                allUniversalFlatEntityMaps: allRelatedFlatEntityMaps,
                authContext,
                metadataShareCacheDataMaps: allRelatedFlatEntityMaps,
              }),
            ),
      )
      .map((flatEntityToUpdate) =>
        buildPrivatableEntityNotFoundFailure({
          type: 'update',
          metadataName,
          universalIdentifier: flatEntityToUpdate.universalIdentifier,
        }),
      );
  });
