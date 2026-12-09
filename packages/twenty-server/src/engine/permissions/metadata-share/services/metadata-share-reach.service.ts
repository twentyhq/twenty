/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type MetadataIdsByMetadataName } from 'src/engine/core-modules/metadata-share/types/metadata-share-maps.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { type PrivatableEntity } from 'src/engine/permissions/metadata-permissions/types/privatable-entity.type';
import { isPrivatableEntityVisibleToCaller } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-entity-visible-to-caller.util';
import { ShareableMetadataName } from 'src/engine/permissions/metadata-share/enums/shareable-metadata-name.enum';
import { type UniversalIdentifiersSharedWithCallerByMetadataName } from 'src/engine/permissions/metadata-share/types/universal-identifiers-shared-with-caller-by-metadata-name.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class MetadataShareReachService {
  constructor(
    private readonly featureFlagService: FeatureFlagService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async partitionByVisibilityToCaller<
    TPrivatableEntity extends PrivatableEntity & { id: string },
  >({
    workspaceId,
    metadataName,
    privatableEntities,
  }: {
    workspaceId: string;
    metadataName: ShareableMetadataName;
    privatableEntities: TPrivatableEntity[];
  }): Promise<{ visible: TPrivatableEntity[]; hidden: TPrivatableEntity[] }> {
    const authContext = workspaceAuthContextStorage.getStore();

    const metadataIdsByMetadataNameSharedWithCaller =
      await this.findMetadataIdsByMetadataNameSharedWithCaller({
        workspaceId,
        authContext,
      });

    const metadataIdsSharedWithCaller = new Set(
      metadataIdsByMetadataNameSharedWithCaller.flatMap(
        (metadataIdsByMetadataName) =>
          metadataIdsByMetadataName[metadataName] ?? [],
      ),
    );

    const visible: TPrivatableEntity[] = [];
    const hidden: TPrivatableEntity[] = [];

    for (const privatableEntity of privatableEntities) {
      if (
        isPrivatableEntityVisibleToCaller({ privatableEntity, authContext }) ||
        metadataIdsSharedWithCaller.has(privatableEntity.id)
      ) {
        visible.push(privatableEntity);
      } else {
        hidden.push(privatableEntity);
      }
    }

    return { visible, hidden };
  }

  async findUniversalIdentifiersSharedWithCaller({
    workspaceId,
    authContext,
    allFlatEntityMaps,
  }: {
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
    allFlatEntityMaps: Partial<AllFlatEntityMaps>;
  }): Promise<UniversalIdentifiersSharedWithCallerByMetadataName> {
    const universalIdentifiersSharedWithCallerByMetadataName: UniversalIdentifiersSharedWithCallerByMetadataName =
      {};

    const hasShareableFlatEntityMaps = Object.values(
      ShareableMetadataName,
    ).some((metadataName) =>
      isDefined(allFlatEntityMaps[getMetadataFlatEntityMapsKey(metadataName)]),
    );

    if (!hasShareableFlatEntityMaps) {
      return universalIdentifiersSharedWithCallerByMetadataName;
    }

    const metadataIdsByMetadataNameSharedWithCaller =
      await this.findMetadataIdsByMetadataNameSharedWithCaller({
        workspaceId,
        authContext,
      });

    for (const metadataName of Object.values(ShareableMetadataName)) {
      const flatEntityMaps =
        allFlatEntityMaps[getMetadataFlatEntityMapsKey(metadataName)];

      if (!isDefined(flatEntityMaps)) {
        continue;
      }

      universalIdentifiersSharedWithCallerByMetadataName[metadataName] =
        new Set(
          metadataIdsByMetadataNameSharedWithCaller
            .flatMap(
              (metadataIdsByMetadataName) =>
                metadataIdsByMetadataName[metadataName] ?? [],
            )
            .map(
              (metadataId) =>
                flatEntityMaps.universalIdentifierById[metadataId],
            )
            .filter(isDefined),
        );
    }

    return universalIdentifiersSharedWithCallerByMetadataName;
  }

  private async findMetadataIdsByMetadataNameSharedWithCaller({
    workspaceId,
    authContext,
  }: {
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<MetadataIdsByMetadataName[]> {
    if (
      !isDefined(authContext) ||
      !isUserAuthContext(authContext) ||
      !(await this.featureFlagService.isFeatureEnabled(
        FeatureFlagKey.IS_METADATA_SHARING_ENABLED,
        workspaceId,
      ))
    ) {
      return [];
    }

    const { metadataShareMaps, userWorkspaceRoleMap } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'metadataShareMaps',
        'userWorkspaceRoleMap',
      ]);

    return [
      metadataShareMaps.metadataIdsByUserWorkspaceIdAndMetadataName[
        authContext.userWorkspaceId
      ],
      ...(userWorkspaceRoleMap[authContext.userWorkspaceId] ?? []).map(
        (roleId) =>
          metadataShareMaps.metadataIdsByRoleIdAndMetadataName[roleId],
      ),
    ].filter(isDefined);
  }
}
