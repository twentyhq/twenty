import { Injectable } from '@nestjs/common';

import { assertIsDefinedOrThrow } from 'twenty-shared/utils';
import { type DataSource } from 'typeorm';

import { type InboxIndexRename } from 'src/database/commands/upgrade-version-command/2-66/utils/build-inbox-index-renames.util';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { getMetadataRelatedMetadataNames } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-related-metadata-names.util';
import { IndexMetadataEntity } from 'src/engine/metadata-modules/index-metadata/index-metadata.entity';
import { WorkspaceSchemaManagerService } from 'src/engine/twenty-orm/workspace-schema-manager/workspace-schema-manager.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';

@Injectable()
export class InboxIndexRenameService {
  constructor(
    private readonly workspaceSchemaManagerService: WorkspaceSchemaManagerService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async applyInboxIndexRenames({
    dataSource,
    workspaceId,
    inboxIndexRenames,
  }: {
    dataSource: DataSource;
    workspaceId: string;
    inboxIndexRenames: InboxIndexRename[];
  }): Promise<void> {
    const schemaName = getWorkspaceSchemaName(workspaceId);

    await dataSource.transaction(async (entityManager) => {
      const queryRunner = entityManager.queryRunner;

      assertIsDefinedOrThrow(queryRunner);

      for (const { indexMetadataId, fromName, toName } of inboxIndexRenames) {
        await this.workspaceSchemaManagerService.indexManager.renameIndexWithoutRebuild(
          {
            queryRunner,
            schemaName,
            fromIndexName: fromName,
            toIndexName: toName,
          },
        );

        await entityManager
          .getRepository(IndexMetadataEntity)
          .update({ id: indexMetadataId, workspaceId }, { name: toName });
      }
    });

    await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
      ...new Set(
        ['index' as const, ...getMetadataRelatedMetadataNames('index')].map(
          getMetadataFlatEntityMapsKey,
        ),
      ),
    ]);
  }
}
