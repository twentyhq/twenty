/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type FlatMetadataShare } from 'src/engine/core-modules/metadata-share/types/flat-metadata-share.type';
import { type PrivatableEntity } from 'src/engine/permissions/metadata-permissions/types/privatable-entity.type';
import { isPrivatableEntityVisibleToCaller } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-entity-visible-to-caller.util';
import { type ShareableMetadataName } from 'src/engine/permissions/metadata-share/enums/shareable-metadata-name.enum';
import { findFlatMetadataSharesForUserWorkspace } from 'src/engine/permissions/internal/metadata-share/utils/find-flat-metadata-shares-for-user-workspace.util';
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

    const flatMetadataSharesOfCaller =
      await this.findFlatMetadataSharesOfCaller({ workspaceId, authContext });

    const metadataIdsSharedWithCaller = new Set(
      flatMetadataSharesOfCaller
        .filter(
          (flatMetadataShare) =>
            flatMetadataShare.metadataName === metadataName,
        )
        .map(({ metadataId }) => metadataId),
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

  private async findFlatMetadataSharesOfCaller({
    workspaceId,
    authContext,
  }: {
    workspaceId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<FlatMetadataShare[]> {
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

    const { flatMetadataShareMaps, userWorkspaceRoleMap } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatMetadataShareMaps',
        'userWorkspaceRoleMap',
      ]);

    return findFlatMetadataSharesForUserWorkspace({
      userWorkspaceId: authContext.userWorkspaceId,
      flatMetadataShareMaps,
      userWorkspaceRoleMap,
    });
  }
}
