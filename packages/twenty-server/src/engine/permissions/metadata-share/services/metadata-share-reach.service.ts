/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { type ShareableMetadataName } from 'src/engine/permissions/metadata-share/enums/shareable-metadata-name.enum';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class MetadataShareReachService {
  constructor(
    private readonly featureFlagService: FeatureFlagService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async findMetadataIdsSharedWithCaller({
    workspaceId,
    metadataName,
  }: {
    workspaceId: string;
    metadataName: ShareableMetadataName;
  }): Promise<ReadonlySet<string>> {
    const authContext = workspaceAuthContextStorage.getStore();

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

    const { metadataShareMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'metadataShareMaps',
      ]);

    return new Set(
      metadataShareMaps.metadataIdsByUserWorkspaceIdAndMetadataName[
        authContext.userWorkspaceId
      ]?.[metadataName] ?? [],
    );
  }
}
