/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { type RecordAccessGroupComputationMetadataMaps } from 'src/engine/permissions/internal/access-group/types/record-access-group-computation-metadata-maps.type';
import { withRolesRowLevelRulesSummary } from 'src/engine/permissions/internal/rls/utils/with-roles-row-level-rules-summary.util';
import { resolveRelatedRecordPaths } from 'src/engine/permissions/internal/related-record-path/utils/resolve-related-record-paths.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class RecordAccessGroupMetadataMapsService {
  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  async findAfterMarkingLocalCacheStale(
    workspaceId: string,
  ): Promise<RecordAccessGroupComputationMetadataMaps> {
    await this.workspaceCacheService.markWorkspaceLocalCacheStale(workspaceId);

    return this.find(workspaceId);
  }

  async find(
    workspaceId: string,
  ): Promise<RecordAccessGroupComputationMetadataMaps> {
    const { flatRelatedRecordPathMaps, ...metadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'featureFlagsMap',
        'flatObjectMetadataMaps',
        'flatFieldMetadataMaps',
        'flatFieldMetadataOptionMaps',
        'rolesPermissions',
        'flatRelatedRecordPathMaps',
      ]);

    return withRolesRowLevelRulesSummary({
      ...metadataMaps,
      resolvedRelatedRecordPaths: resolveRelatedRecordPaths({
        ...metadataMaps,
        flatRelatedRecordPathMaps,
      }),
    });
  }
}
