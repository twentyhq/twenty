import { Command } from 'nest-commander';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { DataSource } from 'typeorm';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import {
  WorkspaceSchemaManagerException,
  WorkspaceSchemaManagerExceptionCode,
} from 'src/engine/twenty-orm/workspace-schema-manager/exceptions/workspace-schema-manager.exception';
import { WorkspaceSchemaManagerService } from 'src/engine/twenty-orm/workspace-schema-manager/workspace-schema-manager.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { PARTICIPANT_HANDLE_INDEXES } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/constants/participant-handle-indexes.constant';

const INDEX_BUILD_TIMEOUT_MS = 60 * 60 * 1000;

@RegisteredWorkspaceCommand('2.75.0', 1797860672126)
@Command({
  name: 'upgrade:2-75:index-participant-handles',
  description:
    'Index case-insensitive message and calendar participant handles',
})
export class IndexParticipantHandlesCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly workspaceSchemaManagerService: WorkspaceSchemaManagerService,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    dataSource,
    options,
  }: RunOnWorkspaceArgs): Promise<void> {
    if (!isDefined(dataSource)) {
      return;
    }

    if (dataSource.options.type !== 'postgres') {
      throw new WorkspaceSchemaManagerException(
        'Concurrent index builds require PostgreSQL',
        WorkspaceSchemaManagerExceptionCode.INTERNAL_SERVER_ERROR,
      );
    }

    const schemaName = getWorkspaceSchemaName(workspaceId);
    const pending: { indexName: string; invalid: boolean }[] =
      await dataSource.query(
        `SELECT target.index_name AS "indexName", i.indisvalid IS FALSE AS invalid
         FROM unnest($2::text[], $3::text[]) AS target(table_name, index_name)
         LEFT JOIN pg_index i
           ON i.indexrelid = to_regclass(format('%I.%I', $1::text, target.index_name))
          AND i.indrelid = to_regclass(format('%I.%I', $1::text, target.table_name))
         WHERE to_regclass(format('%I.%I', $1::text, target.table_name)) IS NOT NULL
           AND i.indisvalid IS NOT TRUE`,
        [
          schemaName,
          PARTICIPANT_HANDLE_INDEXES.map(({ tableName }) => tableName),
          PARTICIPANT_HANDLE_INDEXES.map(({ index }) => index.name),
        ],
      );

    if (!isNonEmptyArray(pending)) {
      return;
    }

    if (options.dryRun) {
      this.logger.log(
        `[DRY RUN] Would index participant handles in ${schemaName} (${pending.map(({ indexName }) => indexName).join(', ')})`,
      );

      return;
    }

    // Large index builds can outlast the core pool's client-side query timeout.
    const indexDataSource = await new DataSource({
      ...dataSource.options,
      entities: [],
      migrations: [],
      subscribers: [],
      poolSize: 1,
      extra: {
        ...dataSource.options.extra,
        query_timeout: undefined,
        statement_timeout: INDEX_BUILD_TIMEOUT_MS,
      },
    }).initialize();
    const queryRunner = indexDataSource.createQueryRunner();

    try {
      for (const { tableName, index } of PARTICIPANT_HANDLE_INDEXES) {
        const target = pending.find(
          ({ indexName }) => indexName === index.name,
        );

        if (!isDefined(target)) {
          continue;
        }

        // IF NOT EXISTS would keep an invalid index left by an interrupted build.
        if (target.invalid) {
          await this.workspaceSchemaManagerService.indexManager.dropIndex({
            queryRunner,
            schemaName,
            indexName: index.name,
            concurrently: true,
          });
        }

        await this.workspaceSchemaManagerService.indexManager.createIndex({
          queryRunner,
          schemaName,
          tableName,
          index,
          concurrently: true,
        });
      }
    } finally {
      await queryRunner.release();
      await indexDataSource.destroy();
    }
  }
}
