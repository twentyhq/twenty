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

type HiddenUniversalIdentifiers = {
  universalIdentifiers: Set<string>;
  cacheKey: string;
};

@Injectable()
export class FlatEntityMapsVisibleToCallerService {
  private readonly privateFlatEntitiesBySourceFlatEntityMaps = new WeakMap<
    object,
    PrivatableFlatEntity[]
  >();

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
    const requestedFlatMapsKeys = new Set<string>(flatMapsKeys);

    const requestedMetadataNames = Object.values(ALL_METADATA_NAME).filter(
      (metadataName) =>
        requestedFlatMapsKeys.has(getMetadataFlatEntityMapsKey(metadataName)),
    );

    const referencedPrivatableMetadataNames = [
      ...new Set(
        requestedMetadataNames.flatMap((metadataName) =>
          this.getReferencedPrivatableMetadataNames(metadataName),
        ),
      ),
    ];

    if (
      (isDefined(authContext) && isSystemAuthContext(authContext)) ||
      referencedPrivatableMetadataNames.length === 0
    ) {
      return this.workspaceCacheService.getOrRecompute(
        workspaceId,
        flatMapsKeys,
      );
    }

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

    const requestedFlatEntityMaps =
      await this.workspaceCacheService.getOrRecompute(
        workspaceId,
        flatMapsKeys,
      );

    const metadataShareCacheDataMaps =
      await this.findMetadataShareCacheDataMapsOfCaller({
        workspaceId,
        authContext,
        referencedPrivatableMetadataNames,
      });

    const hiddenUniversalIdentifiersByPrivatableMetadataName = new Map<
      PrivatableMetadataName,
      HiddenUniversalIdentifiers
    >(
      referencedPrivatableMetadataNames.map((privatableMetadataName) => [
        privatableMetadataName,
        this.findHiddenUniversalIdentifiers({
          privateFlatEntities: this.findPrivateFlatEntities(
            flatEntityMaps[
              getMetadataFlatEntityMapsKey(privatableMetadataName)
            ],
          ),
          universalIdentifiersSharedWithCaller: isDefined(
            metadataShareCacheDataMaps,
          )
            ? findMetadataUniversalIdentifiersSharedWithCaller({
                metadataName: privatableMetadataName,
                authContext,
                metadataShareCacheDataMaps,
              })
            : new Set<string>(),
          authContext,
        }),
      ]),
    );

    const flatEntityMapsVisibleToCaller = Object.assign(
      {},
      requestedFlatEntityMaps,
    );

    for (const metadataName of requestedMetadataNames) {
      const flatMapsKey = getMetadataFlatEntityMapsKey(metadataName);

      Object.assign(flatEntityMapsVisibleToCaller, {
        [flatMapsKey]: this.getOrComputeFlatEntityMapsVisibleToCaller({
          metadataName,
          sourceFlatEntityMaps: flatEntityMaps[flatMapsKey],
          hiddenUniversalIdentifiersByPrivatableMetadataName,
        }),
      });
    }

    return flatEntityMapsVisibleToCaller;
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

  private findPrivateFlatEntities(privatableFlatEntityMaps: {
    byUniversalIdentifier: Partial<Record<string, PrivatableFlatEntity>>;
  }): PrivatableFlatEntity[] {
    const memoizedPrivateFlatEntities =
      this.privateFlatEntitiesBySourceFlatEntityMaps.get(
        privatableFlatEntityMaps,
      );

    if (isDefined(memoizedPrivateFlatEntities)) {
      return memoizedPrivateFlatEntities;
    }

    const privateFlatEntities = Object.values(
      privatableFlatEntityMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .filter(
        (privatableFlatEntity) => privatableFlatEntity.isPrivate !== false,
      );

    this.privateFlatEntitiesBySourceFlatEntityMaps.set(
      privatableFlatEntityMaps,
      privateFlatEntities,
    );

    return privateFlatEntities;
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

  private findHiddenUniversalIdentifiers({
    privateFlatEntities,
    universalIdentifiersSharedWithCaller,
    authContext,
  }: {
    privateFlatEntities: PrivatableFlatEntity[];
    universalIdentifiersSharedWithCaller: Set<string>;
    authContext: WorkspaceAuthContext | undefined;
  }): HiddenUniversalIdentifiers {
    const hiddenUniversalIdentifiers = privateFlatEntities
      .filter(
        (privateFlatEntity) =>
          !isPrivatableEntityVisibleToCaller({
            privatableEntity: privateFlatEntity,
            authContext,
          }) &&
          !universalIdentifiersSharedWithCaller.has(
            privateFlatEntity.universalIdentifier,
          ),
      )
      .map(({ universalIdentifier }) => universalIdentifier);

    return {
      universalIdentifiers: new Set(hiddenUniversalIdentifiers),
      cacheKey: hiddenUniversalIdentifiers.join(','),
    };
  }

  private getOrComputeFlatEntityMapsVisibleToCaller({
    metadataName,
    sourceFlatEntityMaps,
    hiddenUniversalIdentifiersByPrivatableMetadataName,
  }: {
    metadataName: AllMetadataName;
    sourceFlatEntityMaps: FlatEntityMaps<SyncableFlatEntity>;
    hiddenUniversalIdentifiersByPrivatableMetadataName: Map<
      PrivatableMetadataName,
      HiddenUniversalIdentifiers
    >;
  }): FlatEntityMaps<SyncableFlatEntity> {
    const referencedHiddenUniversalIdentifiers =
      this.getReferencedPrivatableMetadataNames(metadataName).flatMap(
        (privatableMetadataName) => {
          const hiddenUniversalIdentifiers =
            hiddenUniversalIdentifiersByPrivatableMetadataName.get(
              privatableMetadataName,
            );

          return isDefined(hiddenUniversalIdentifiers) &&
            hiddenUniversalIdentifiers.universalIdentifiers.size > 0
            ? [{ privatableMetadataName, hiddenUniversalIdentifiers }]
            : [];
        },
      );

    if (referencedHiddenUniversalIdentifiers.length === 0) {
      return sourceFlatEntityMaps;
    }

    const cacheKey = referencedHiddenUniversalIdentifiers
      .map(
        ({ privatableMetadataName, hiddenUniversalIdentifiers }) =>
          `${privatableMetadataName}:${hiddenUniversalIdentifiers.cacheKey}`,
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
        }).every(
          (reference) =>
            !hiddenUniversalIdentifiersByPrivatableMetadataName
              .get(reference.metadataName)
              ?.universalIdentifiers.has(reference.universalIdentifier),
        )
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
