/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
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

    const metadataIdsSharedWithCaller =
      await this.findMetadataIdsSharedWithCaller({
        workspaceId,
        metadataName,
        authContext,
      });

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

    for (const metadataName of Object.values(ShareableMetadataName)) {
      const flatEntityMaps =
        allFlatEntityMaps[getMetadataFlatEntityMapsKey(metadataName)];

      if (!isDefined(flatEntityMaps)) {
        continue;
      }

      const metadataIdsSharedWithCaller =
        await this.findMetadataIdsSharedWithCaller({
          workspaceId,
          metadataName,
          authContext,
        });

      universalIdentifiersSharedWithCallerByMetadataName[metadataName] =
        new Set(
          [...metadataIdsSharedWithCaller].flatMap((metadataId) => {
            const universalIdentifier =
              flatEntityMaps.universalIdentifierById[metadataId];

            return isDefined(universalIdentifier) ? [universalIdentifier] : [];
          }),
        );
    }

    return universalIdentifiersSharedWithCallerByMetadataName;
  }

  private async findMetadataIdsSharedWithCaller({
    workspaceId,
    metadataName,
    authContext,
  }: {
    workspaceId: string;
    metadataName: ShareableMetadataName;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<ReadonlySet<string>> {
    if (
      !isDefined(authContext) ||
      !isUserAuthContext(authContext) ||
      !(await this.featureFlagService.isFeatureEnabled(
        FeatureFlagKey.IS_METADATA_SHARING_ENABLED,
        workspaceId,
      ))
    ) {
      return new Set();
    }

    const { metadataShareMaps, userWorkspaceRoleMap } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'metadataShareMaps',
        'userWorkspaceRoleMap',
      ]);

    return new Set([
      ...(metadataShareMaps.metadataIdsByUserWorkspaceIdAndMetadataName[
        authContext.userWorkspaceId
      ]?.[metadataName] ?? []),
      ...(userWorkspaceRoleMap[authContext.userWorkspaceId] ?? []).flatMap(
        (roleId) =>
          metadataShareMaps.metadataIdsByRoleIdAndMetadataName[roleId]?.[
            metadataName
          ] ?? [],
      ),
    ]);
  }
}
