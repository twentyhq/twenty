/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { type PrivatableEntity } from 'src/engine/permissions/metadata-permissions/types/privatable-entity.type';
import { isPrivatableEntityVisibleToCaller } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-entity-visible-to-caller.util';
import { type ShareableMetadataName } from 'src/engine/permissions/metadata-share/enums/shareable-metadata-name.enum';
import { findFlatMetadataSharesForUserWorkspace } from 'src/engine/permissions/metadata-share/utils/find-flat-metadata-shares-for-user-workspace.util';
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
    let sharedMetadataIds: Set<string> | undefined;

    if (isDefined(authContext) && isUserAuthContext(authContext)) {
      const getSharedMetadataIds = await this.buildSharedMetadataIdsLookup({
        workspaceId,
        metadataName,
      });

      sharedMetadataIds = getSharedMetadataIds?.(authContext.userWorkspaceId);
    }

    const visible: TPrivatableEntity[] = [];
    const hidden: TPrivatableEntity[] = [];

    for (const privatableEntity of privatableEntities) {
      if (
        isPrivatableEntityVisibleToCaller({ privatableEntity, authContext }) ||
        sharedMetadataIds?.has(privatableEntity.id)
      ) {
        visible.push(privatableEntity);
      } else {
        hidden.push(privatableEntity);
      }
    }

    return { visible, hidden };
  }

  async buildSharedMetadataIdsLookup({
    workspaceId,
    metadataName,
  }: {
    workspaceId: string;
    metadataName: ShareableMetadataName;
  }) {
    if (
      !(await this.featureFlagService.isFeatureEnabled(
        FeatureFlagKey.IS_METADATA_SHARING_ENABLED,
        workspaceId,
      ))
    ) {
      return undefined;
    }

    const shareMaps = await this.workspaceCacheService.getOrRecompute(
      workspaceId,
      ['flatMetadataShareMaps', 'userWorkspaceRoleMap'],
    );

    return (userWorkspaceId: string) =>
      new Set(
        findFlatMetadataSharesForUserWorkspace({
          userWorkspaceId,
          ...shareMaps,
        })
          .filter((share) => share.metadataName === metadataName)
          .map(({ metadataId }) => metadataId),
      );
  }
}
