import { Injectable } from '@nestjs/common';

import {
  ALL_METADATA_NAME,
  type AllMetadataName,
} from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { isSystemAuthContext } from 'src/engine/core-modules/auth/guards/is-system-auth-context.guard';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type SyncableFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { MAX_FLAT_ENTITY_MAPS_VISIBLE_TO_CALLER_PER_SOURCE } from 'src/engine/permissions/metadata-permissions/constants/max-flat-entity-maps-visible-to-caller-per-source.constant';
import { type PrivatableEntity } from 'src/engine/permissions/metadata-permissions/types/privatable-entity.type';
import { type PrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/types/privatable-metadata-name.type';
import { getPrivatableEntityReferences } from 'src/engine/permissions/metadata-permissions/utils/get-privatable-entity-references.util';
import { getPrivatableManyToOneRelations } from 'src/engine/permissions/metadata-permissions/utils/get-privatable-many-to-one-relations.util';
import { isPrivatableEntityVisibleToCaller } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-entity-visible-to-caller.util';
import { isPrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-metadata-name.util';
import { ShareableMetadataName } from 'src/engine/permissions/metadata-share/enums/shareable-metadata-name.enum';
import {
  findMetadataUniversalIdentifiersSharedWithCaller,
  type MetadataShareCacheDataMaps,
} from 'src/engine/permissions/metadata-share/utils/find-metadata-universal-identifiers-shared-with-caller.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { type WorkspaceCacheDataMap } from 'src/engine/workspace-cache/types/workspace-cache-key.type';
import { addFlatEntityToFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/utils/add-flat-entity-to-flat-entity-maps-through-mutation-or-throw.util';

type PrivatableFlatEntity = PrivatableEntity & { universalIdentifier: string };

type PrivatableFlatEntityMaps = {
  byUniversalIdentifier: Partial<Record<string, PrivatableFlatEntity>>;
};

type PrivateFlatEntitiesIndex = {
  version: number;
  privateUniversalIdentifiers: Set<string>;
  privateFlatEntitiesByCreatorUserWorkspaceId: Map<
    string,
    PrivatableFlatEntity[]
  >;
};

type PrivateUniversalIdentifiersOfCaller = {
  privateUniversalIdentifiers: Set<string>;
  privateUniversalIdentifiersVisibleToCaller: Set<string>;
  cacheKey: string;
};

type FlatEntityMapsOfCaller = {
  sourceFlatEntityMapsByMetadataName: Map<
    AllMetadataName,
    FlatEntityMaps<SyncableFlatEntity>
  >;
  privatableFlatEntityMapsByMetadataName: Map<
    PrivatableMetadataName,
    PrivatableFlatEntityMaps
  >;
  universalIdentifiersSharedWithCallerByMetadataName: Map<
    PrivatableMetadataName,
    Set<string>
  >;
};

@Injectable()
export class FlatEntityMapsVisibleToCallerService {
  private readonly privateFlatEntitiesIndexByPrivatableFlatEntityMaps =
    new WeakMap<object, PrivateFlatEntitiesIndex>();

  private privateFlatEntitiesIndexVersion = 0;

  private readonly flatEntityMapsVisibleToCallerBySourceFlatEntityMaps =
    new WeakMap<object, Map<string, FlatEntityMaps<SyncableFlatEntity>>>();

  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  async getOrRecomputeFlatEntityMapsVisibleToCaller<
    TFlatMapsKeys extends (keyof AllFlatEntityMaps)[],
  >({
    workspaceId,
    flatMapsKeys,
    authContext = workspaceAuthContextStorage.getStore(),
  }: {
    workspaceId: string;
    flatMapsKeys: TFlatMapsKeys;
    authContext?: WorkspaceAuthContext;
  }): Promise<Pick<WorkspaceCacheDataMap, TFlatMapsKeys[number]>> {
    const requestedFlatEntityMaps =
      await this.workspaceCacheService.getOrRecompute(
        workspaceId,
        flatMapsKeys,
      );

    const flatEntityMapsOfCaller = await this.findFlatEntityMapsOfCaller({
      workspaceId,
      flatMapsKeys,
      authContext,
    });

    if (
      flatEntityMapsOfCaller.privatableFlatEntityMapsByMetadataName.size === 0
    ) {
      return requestedFlatEntityMaps;
    }

    const privateUniversalIdentifiersOfCallerByPrivatableMetadataName = new Map<
      PrivatableMetadataName,
      PrivateUniversalIdentifiersOfCaller
    >(
      [...flatEntityMapsOfCaller.privatableFlatEntityMapsByMetadataName].map(
        ([privatableMetadataName, privatableFlatEntityMaps]) => [
          privatableMetadataName,
          this.findPrivateUniversalIdentifiersOfCaller({
            privatableFlatEntityMaps,
            universalIdentifiersSharedWithCaller:
              flatEntityMapsOfCaller.universalIdentifiersSharedWithCallerByMetadataName.get(
                privatableMetadataName,
              ) ?? new Set<string>(),
            authContext,
          }),
        ],
      ),
    );

    const flatEntityMapsVisibleToCaller = Object.assign(
      {},
      requestedFlatEntityMaps,
    );

    for (const [
      metadataName,
      sourceFlatEntityMaps,
    ] of flatEntityMapsOfCaller.sourceFlatEntityMapsByMetadataName) {
      Object.assign(flatEntityMapsVisibleToCaller, {
        [getMetadataFlatEntityMapsKey(metadataName)]:
          this.getOrComputeFlatEntityMapsVisibleToCaller({
            metadataName,
            sourceFlatEntityMaps,
            privateUniversalIdentifiersOfCallerByPrivatableMetadataName,
          }),
      });
    }

    return flatEntityMapsVisibleToCaller;
  }

  async findFlatEntityMapsByIdsVisibleToCaller<
    TFlatMapsKeys extends (keyof AllFlatEntityMaps)[],
  >({
    workspaceId,
    flatMapsKeys,
    flatEntityIds,
    authContext = workspaceAuthContextStorage.getStore(),
  }: {
    workspaceId: string;
    flatMapsKeys: TFlatMapsKeys;
    flatEntityIds: string[];
    authContext?: WorkspaceAuthContext;
  }): Promise<Pick<WorkspaceCacheDataMap, TFlatMapsKeys[number]>> {
    const requestedFlatEntityMaps =
      await this.workspaceCacheService.getOrRecompute(
        workspaceId,
        flatMapsKeys,
      );

    const flatEntityMapsOfCaller = await this.findFlatEntityMapsOfCaller({
      workspaceId,
      flatMapsKeys,
      authContext,
    });

    const flatEntityMapsVisibleToCaller = Object.assign(
      {},
      requestedFlatEntityMaps,
    );

    for (const [
      metadataName,
      sourceFlatEntityMaps,
    ] of flatEntityMapsOfCaller.sourceFlatEntityMapsByMetadataName) {
      const flatEntityMapsOfIdsVisibleToCaller: FlatEntityMaps<SyncableFlatEntity> =
        createEmptyFlatEntityMaps();

      for (const flatEntity of findManyFlatEntityByIdInFlatEntityMaps({
        flatEntityIds: [...new Set(flatEntityIds)],
        flatEntityMaps: sourceFlatEntityMaps,
      })) {
        if (
          this.isFlatEntityVisibleToCaller({
            metadataName,
            flatEntity,
            flatEntityMapsOfCaller,
            authContext,
          })
        ) {
          addFlatEntityToFlatEntityMapsThroughMutationOrThrow({
            flatEntity,
            flatEntityMapsToMutate: flatEntityMapsOfIdsVisibleToCaller,
          });
        }
      }

      Object.assign(flatEntityMapsVisibleToCaller, {
        [getMetadataFlatEntityMapsKey(metadataName)]:
          flatEntityMapsOfIdsVisibleToCaller,
      });
    }

    return flatEntityMapsVisibleToCaller;
  }

  private async findFlatEntityMapsOfCaller({
    workspaceId,
    flatMapsKeys,
    authContext,
  }: {
    workspaceId: string;
    flatMapsKeys: (keyof AllFlatEntityMaps)[];
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<FlatEntityMapsOfCaller> {
    const requestedFlatMapsKeys = new Set<string>(flatMapsKeys);

    const requestedMetadataNames = Object.values(ALL_METADATA_NAME).filter(
      (metadataName) =>
        requestedFlatMapsKeys.has(getMetadataFlatEntityMapsKey(metadataName)),
    );

    const referencedPrivatableMetadataNames: PrivatableMetadataName[] =
      isDefined(authContext) && isSystemAuthContext(authContext)
        ? []
        : [
            ...new Set(
              requestedMetadataNames.flatMap((metadataName) =>
                this.getReferencedPrivatableMetadataNames(metadataName),
              ),
            ),
          ];

    const cacheKeyNames: (keyof AllFlatEntityMaps)[] = [
      ...new Set([
        ...flatMapsKeys,
        ...referencedPrivatableMetadataNames.map((privatableMetadataName) =>
          getMetadataFlatEntityMapsKey(privatableMetadataName),
        ),
      ]),
    ];

    const flatEntityMaps = await this.workspaceCacheService.getOrRecompute(
      workspaceId,
      cacheKeyNames,
    );

    const metadataShareCacheDataMaps =
      await this.findMetadataShareCacheDataMapsOfCaller({
        workspaceId,
        authContext,
        referencedPrivatableMetadataNames,
      });

    return {
      sourceFlatEntityMapsByMetadataName: new Map<
        AllMetadataName,
        FlatEntityMaps<SyncableFlatEntity>
      >(
        requestedMetadataNames.map((metadataName) => [
          metadataName,
          flatEntityMaps[getMetadataFlatEntityMapsKey(metadataName)],
        ]),
      ),
      privatableFlatEntityMapsByMetadataName: new Map<
        PrivatableMetadataName,
        PrivatableFlatEntityMaps
      >(
        referencedPrivatableMetadataNames.map((privatableMetadataName) => [
          privatableMetadataName,
          flatEntityMaps[getMetadataFlatEntityMapsKey(privatableMetadataName)],
        ]),
      ),
      universalIdentifiersSharedWithCallerByMetadataName: new Map<
        PrivatableMetadataName,
        Set<string>
      >(
        referencedPrivatableMetadataNames.map((privatableMetadataName) => [
          privatableMetadataName,
          isDefined(metadataShareCacheDataMaps)
            ? findMetadataUniversalIdentifiersSharedWithCaller({
                metadataName: privatableMetadataName,
                authContext,
                metadataShareCacheDataMaps,
              })
            : new Set<string>(),
        ]),
      ),
    };
  }

  private isFlatEntityVisibleToCaller({
    metadataName,
    flatEntity,
    flatEntityMapsOfCaller,
    authContext,
  }: {
    metadataName: AllMetadataName;
    flatEntity: SyncableFlatEntity;
    flatEntityMapsOfCaller: FlatEntityMapsOfCaller;
    authContext: WorkspaceAuthContext | undefined;
  }): boolean {
    return getPrivatableEntityReferences({
      metadataName,
      universalFlatEntity: flatEntity,
    }).every((reference) => {
      const privatableFlatEntity =
        flatEntityMapsOfCaller.privatableFlatEntityMapsByMetadataName.get(
          reference.metadataName,
        )?.byUniversalIdentifier[reference.universalIdentifier];

      return (
        !isDefined(privatableFlatEntity) ||
        isPrivatableEntityVisibleToCaller({
          privatableEntity: privatableFlatEntity,
          authContext,
        }) ||
        flatEntityMapsOfCaller.universalIdentifiersSharedWithCallerByMetadataName
          .get(reference.metadataName)
          ?.has(reference.universalIdentifier) === true
      );
    });
  }

  private getReferencedPrivatableMetadataNames(
    metadataName: AllMetadataName,
  ): PrivatableMetadataName[] {
    return [
      ...new Set([
        ...(isPrivatableMetadataName(metadataName) ? [metadataName] : []),
        ...getPrivatableManyToOneRelations(metadataName).map(
          (relation) => relation.metadataName,
        ),
      ]),
    ];
  }

  private getOrComputePrivateFlatEntitiesIndex(
    privatableFlatEntityMaps: PrivatableFlatEntityMaps,
  ): PrivateFlatEntitiesIndex {
    const memoizedPrivateFlatEntitiesIndex =
      this.privateFlatEntitiesIndexByPrivatableFlatEntityMaps.get(
        privatableFlatEntityMaps,
      );

    if (isDefined(memoizedPrivateFlatEntitiesIndex)) {
      return memoizedPrivateFlatEntitiesIndex;
    }

    const privateFlatEntities = Object.values(
      privatableFlatEntityMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .filter(
        (privatableFlatEntity) => privatableFlatEntity.isPrivate !== false,
      );

    const privateFlatEntitiesByCreatorUserWorkspaceId = new Map<
      string,
      PrivatableFlatEntity[]
    >();

    for (const privateFlatEntity of privateFlatEntities) {
      if (!isDefined(privateFlatEntity.createdByUserWorkspaceId)) {
        continue;
      }

      const privateFlatEntitiesOfCreator =
        privateFlatEntitiesByCreatorUserWorkspaceId.get(
          privateFlatEntity.createdByUserWorkspaceId,
        ) ?? [];

      privateFlatEntitiesOfCreator.push(privateFlatEntity);
      privateFlatEntitiesByCreatorUserWorkspaceId.set(
        privateFlatEntity.createdByUserWorkspaceId,
        privateFlatEntitiesOfCreator,
      );
    }

    this.privateFlatEntitiesIndexVersion += 1;

    const privateFlatEntitiesIndex: PrivateFlatEntitiesIndex = {
      version: this.privateFlatEntitiesIndexVersion,
      privateUniversalIdentifiers: new Set(
        privateFlatEntities.map(
          ({ universalIdentifier }) => universalIdentifier,
        ),
      ),
      privateFlatEntitiesByCreatorUserWorkspaceId,
    };

    this.privateFlatEntitiesIndexByPrivatableFlatEntityMaps.set(
      privatableFlatEntityMaps,
      privateFlatEntitiesIndex,
    );

    return privateFlatEntitiesIndex;
  }

  private async findMetadataShareCacheDataMapsOfCaller({
    workspaceId,
    authContext,
    referencedPrivatableMetadataNames,
  }: {
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
    referencedPrivatableMetadataNames: PrivatableMetadataName[];
  }): Promise<MetadataShareCacheDataMaps | undefined> {
    const shareableMetadataNames = Object.values<string>(ShareableMetadataName);

    if (
      !isDefined(authContext) ||
      !isUserAuthContext(authContext) ||
      !referencedPrivatableMetadataNames.some((privatableMetadataName) =>
        shareableMetadataNames.includes(privatableMetadataName),
      )
    ) {
      return undefined;
    }

    return this.workspaceCacheService.getOrRecompute(workspaceId, [
      'featureFlagsMap',
      'flatMetadataShareMaps',
      'userWorkspaceRoleMap',
    ]);
  }

  private findPrivateUniversalIdentifiersOfCaller({
    privatableFlatEntityMaps,
    universalIdentifiersSharedWithCaller,
    authContext,
  }: {
    privatableFlatEntityMaps: PrivatableFlatEntityMaps;
    universalIdentifiersSharedWithCaller: Set<string>;
    authContext: WorkspaceAuthContext | undefined;
  }): PrivateUniversalIdentifiersOfCaller {
    const {
      version,
      privateUniversalIdentifiers,
      privateFlatEntitiesByCreatorUserWorkspaceId,
    } = this.getOrComputePrivateFlatEntitiesIndex(privatableFlatEntityMaps);

    const privateFlatEntitiesCreatedByCaller =
      isDefined(authContext) && isUserAuthContext(authContext)
        ? (privateFlatEntitiesByCreatorUserWorkspaceId.get(
            authContext.userWorkspaceId,
          ) ?? [])
        : [];

    const privateUniversalIdentifiersVisibleToCaller = new Set([
      ...privateFlatEntitiesCreatedByCaller
        .filter((privateFlatEntity) =>
          isPrivatableEntityVisibleToCaller({
            privatableEntity: privateFlatEntity,
            authContext,
          }),
        )
        .map(({ universalIdentifier }) => universalIdentifier),
      ...[...universalIdentifiersSharedWithCaller].filter(
        (universalIdentifier) =>
          privateUniversalIdentifiers.has(universalIdentifier),
      ),
    ]);

    return {
      privateUniversalIdentifiers,
      privateUniversalIdentifiersVisibleToCaller,
      cacheKey: `${version}:${[...privateUniversalIdentifiersVisibleToCaller]
        .sort()
        .join(',')}`,
    };
  }

  private getOrComputeFlatEntityMapsVisibleToCaller({
    metadataName,
    sourceFlatEntityMaps,
    privateUniversalIdentifiersOfCallerByPrivatableMetadataName,
  }: {
    metadataName: AllMetadataName;
    sourceFlatEntityMaps: FlatEntityMaps<SyncableFlatEntity>;
    privateUniversalIdentifiersOfCallerByPrivatableMetadataName: Map<
      PrivatableMetadataName,
      PrivateUniversalIdentifiersOfCaller
    >;
  }): FlatEntityMaps<SyncableFlatEntity> {
    const referencedPrivateUniversalIdentifiersOfCaller =
      this.getReferencedPrivatableMetadataNames(metadataName).flatMap(
        (privatableMetadataName) => {
          const privateUniversalIdentifiersOfCaller =
            privateUniversalIdentifiersOfCallerByPrivatableMetadataName.get(
              privatableMetadataName,
            );

          return isDefined(privateUniversalIdentifiersOfCaller) &&
            privateUniversalIdentifiersOfCaller
              .privateUniversalIdentifiersVisibleToCaller.size <
              privateUniversalIdentifiersOfCaller.privateUniversalIdentifiers
                .size
            ? [{ privatableMetadataName, privateUniversalIdentifiersOfCaller }]
            : [];
        },
      );

    if (referencedPrivateUniversalIdentifiersOfCaller.length === 0) {
      return sourceFlatEntityMaps;
    }

    const cacheKey = referencedPrivateUniversalIdentifiersOfCaller
      .map(
        ({ privatableMetadataName, privateUniversalIdentifiersOfCaller }) =>
          `${privatableMetadataName}@${privateUniversalIdentifiersOfCaller.cacheKey}`,
      )
      .join('|');

    const flatEntityMapsVisibleToCallerByCacheKey =
      this.flatEntityMapsVisibleToCallerBySourceFlatEntityMaps.get(
        sourceFlatEntityMaps,
      ) ?? new Map<string, FlatEntityMaps<SyncableFlatEntity>>();

    this.flatEntityMapsVisibleToCallerBySourceFlatEntityMaps.set(
      sourceFlatEntityMaps,
      flatEntityMapsVisibleToCallerByCacheKey,
    );

    const memoizedFlatEntityMapsVisibleToCaller =
      flatEntityMapsVisibleToCallerByCacheKey.get(cacheKey);

    if (isDefined(memoizedFlatEntityMapsVisibleToCaller)) {
      flatEntityMapsVisibleToCallerByCacheKey.delete(cacheKey);
      flatEntityMapsVisibleToCallerByCacheKey.set(
        cacheKey,
        memoizedFlatEntityMapsVisibleToCaller,
      );

      return memoizedFlatEntityMapsVisibleToCaller;
    }

    const flatEntityMapsVisibleToCaller: FlatEntityMaps<SyncableFlatEntity> =
      createEmptyFlatEntityMaps();

    for (const flatEntity of Object.values(
      sourceFlatEntityMaps.byUniversalIdentifier,
    )) {
      if (
        isDefined(flatEntity) &&
        getPrivatableEntityReferences({
          metadataName,
          universalFlatEntity: flatEntity,
        }).every((reference) => {
          const privateUniversalIdentifiersOfCaller =
            privateUniversalIdentifiersOfCallerByPrivatableMetadataName.get(
              reference.metadataName,
            );

          return (
            !isDefined(privateUniversalIdentifiersOfCaller) ||
            !privateUniversalIdentifiersOfCaller.privateUniversalIdentifiers.has(
              reference.universalIdentifier,
            ) ||
            privateUniversalIdentifiersOfCaller.privateUniversalIdentifiersVisibleToCaller.has(
              reference.universalIdentifier,
            )
          );
        })
      ) {
        addFlatEntityToFlatEntityMapsThroughMutationOrThrow({
          flatEntity,
          flatEntityMapsToMutate: flatEntityMapsVisibleToCaller,
        });
      }
    }

    flatEntityMapsVisibleToCallerByCacheKey.set(
      cacheKey,
      flatEntityMapsVisibleToCaller,
    );

    const leastRecentlyUsedCacheKey = flatEntityMapsVisibleToCallerByCacheKey
      .keys()
      .next().value;

    if (
      flatEntityMapsVisibleToCallerByCacheKey.size >
        MAX_FLAT_ENTITY_MAPS_VISIBLE_TO_CALLER_PER_SOURCE &&
      isDefined(leastRecentlyUsedCacheKey)
    ) {
      flatEntityMapsVisibleToCallerByCacheKey.delete(leastRecentlyUsedCacheKey);
    }

    return flatEntityMapsVisibleToCaller;
  }
}
