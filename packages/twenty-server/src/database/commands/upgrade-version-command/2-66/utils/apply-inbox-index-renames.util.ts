import { assertIsDefinedOrThrow } from 'twenty-shared/utils';
import { type EntityManager } from 'typeorm';

import { type InboxIndexRename } from 'src/database/commands/upgrade-version-command/2-66/utils/build-inbox-index-renames.util';
import { IndexMetadataEntity } from 'src/engine/metadata-modules/index-metadata/index-metadata.entity';
import { type WorkspaceSchemaIndexManagerService } from 'src/engine/twenty-orm/workspace-schema-manager/services/workspace-schema-index-manager.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';

export const applyInboxIndexRenames = async ({
  entityManager,
  workspaceSchemaIndexManager,
  workspaceId,
  inboxIndexRenames,
}: {
  entityManager: EntityManager;
  workspaceSchemaIndexManager: WorkspaceSchemaIndexManagerService;
  workspaceId: string;
  inboxIndexRenames: InboxIndexRename[];
}): Promise<void> => {
  const queryRunner = entityManager.queryRunner;

  assertIsDefinedOrThrow(queryRunner);

  const schemaName = getWorkspaceSchemaName(workspaceId);

  for (const { indexMetadataId, fromName, toName } of inboxIndexRenames) {
    await workspaceSchemaIndexManager.renameIndexWithoutRebuild({
      queryRunner,
      schemaName,
      fromIndexName: fromName,
      toIndexName: toName,
    });

    await entityManager
      .getRepository(IndexMetadataEntity)
      .update({ id: indexMetadataId, workspaceId }, { name: toName });
  }
};
