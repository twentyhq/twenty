import { type AllMetadataName } from 'twenty-shared/metadata';
import { type FromTo } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type MetadataUniversalFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-universal-flat-entity.type';
import { isUniversalFlatEntityVisibleToCaller } from 'src/engine/permissions/metadata-permissions/utils/is-universal-flat-entity-visible-to-caller.util';
import { type MetadataShareCacheDataMaps } from 'src/engine/permissions/metadata-share/utils/find-metadata-universal-identifiers-shared-with-caller.util';
import { type AllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/all-universal-flat-entity-maps.type';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import {
  compareTwoFlatEntity,
  type UniversalFlatEntityComparison,
} from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/compare-two-universal-flat-entity.util';
import { addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/utils/add-universal-flat-entity-to-universal-flat-entity-maps-through-mutation-or-throw.util';
import { shouldInferDeletionFromMissingEntities } from 'src/engine/workspace-manager/workspace-migration/utils/should-infer-deletion-from-missing-entities.util';
import { type WorkspaceMigrationBuilderOptions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-builder-options.type';

export type DeletedCreatedUpdatedMatrix<T extends AllMetadataName> = {
  createdFlatEntityMaps: MetadataUniversalFlatEntityMaps<T>;
  deletedFlatEntityMaps: MetadataUniversalFlatEntityMaps<T>;
  updatedFlatEntityMaps: {
    byUniversalIdentifier: Record<string, UniversalFlatEntityComparison<T>>;
  };
  notVisibleToCallerFlatEntityMaps: MetadataUniversalFlatEntityMaps<T>;
};

export type UniversalIdentifierItem = {
  universalIdentifier: string;
};

type FlatEntityDeletedCreatedUpdatedMatrixDispatcherArgs<
  T extends AllMetadataName,
> = FromTo<MetadataUniversalFlatEntity<T>[]> & {
  metadataName: T;
  buildOptions: WorkspaceMigrationBuilderOptions;
  allUniversalFlatEntityMaps: AllUniversalFlatEntityMaps;
  metadataShareCacheDataMaps: MetadataShareCacheDataMaps;
};

export const flatEntityDeletedCreatedUpdatedMatrixDispatcher = <
  T extends AllMetadataName,
>({
  from,
  to,
  metadataName,
  buildOptions,
  allUniversalFlatEntityMaps,
  metadataShareCacheDataMaps,
}: FlatEntityDeletedCreatedUpdatedMatrixDispatcherArgs<T>): DeletedCreatedUpdatedMatrix<T> => {
  const initialDispatcher: DeletedCreatedUpdatedMatrix<T> = {
    createdFlatEntityMaps: { byUniversalIdentifier: {} },
    deletedFlatEntityMaps: { byUniversalIdentifier: {} },
    updatedFlatEntityMaps: { byUniversalIdentifier: {} },
    notVisibleToCallerFlatEntityMaps: { byUniversalIdentifier: {} },
  };

  const fromMap = new Map(from.map((obj) => [obj.universalIdentifier, obj]));
  const toMap = new Map(to.map((obj) => [obj.universalIdentifier, obj]));

  if (shouldInferDeletionFromMissingEntities({ buildOptions, metadataName })) {
    for (const [universalIdentifier, fromEntity] of fromMap) {
      if (toMap.has(universalIdentifier)) {
        continue;
      }

      addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
        universalFlatEntity: fromEntity,
        universalFlatEntityMapsToMutate:
          initialDispatcher.deletedFlatEntityMaps,
      });
    }
  }

  for (const [universalIdentifier, toFlatEntity] of toMap) {
    if (fromMap.has(universalIdentifier)) {
      continue;
    }
    addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
      universalFlatEntity: toFlatEntity,
      universalFlatEntityMapsToMutate: initialDispatcher.createdFlatEntityMaps,
    });
  }

  for (const [universalIdentifier, fromUniversalFlatEntity] of fromMap) {
    const toUniversalFlatEntity = toMap.get(universalIdentifier);

    if (!isDefined(toUniversalFlatEntity)) {
      continue;
    }

    const isVisibleToCaller =
      buildOptions.isSystemBuild ||
      [fromUniversalFlatEntity, toUniversalFlatEntity].every(
        (universalFlatEntity) =>
          isUniversalFlatEntityVisibleToCaller({
            metadataName,
            universalFlatEntity,
            allUniversalFlatEntityMaps,
            authContext: buildOptions.authContext,
            metadataShareCacheDataMaps,
          }),
      );

    if (!isVisibleToCaller) {
      addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
        universalFlatEntity: fromUniversalFlatEntity,
        universalFlatEntityMapsToMutate:
          initialDispatcher.notVisibleToCallerFlatEntityMaps,
      });
      continue;
    }

    const comparison = compareTwoFlatEntity({
      fromUniversalFlatEntity,
      toUniversalFlatEntity,
      metadataName,
    });

    if (!isDefined(comparison)) {
      continue;
    }

    initialDispatcher.updatedFlatEntityMaps.byUniversalIdentifier[
      fromUniversalFlatEntity.universalIdentifier
    ] = comparison;
  }

  return initialDispatcher;
};
