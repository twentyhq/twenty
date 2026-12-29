import { InjectDataSource } from '@nestjs/typeorm';
import { Command } from 'nest-commander';
import { FieldMetadataType } from 'twenty-shared/types';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { DataSource } from 'typeorm';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { buildConvertAvatarFieldToIconStatements } from 'src/database/commands/upgrade-version-command/2-77/utils/build-convert-avatar-field-to-icon-statements.util';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { LEGACY_AVATAR_FIELD_METADATA_TYPE } from 'src/engine/metadata-modules/field-metadata/constants/legacy-avatar-field-metadata-type.constant';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { computeObjectTargetTable } from 'src/engine/utils/compute-object-target-table.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { WorkspaceMigrationRunnerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/services/workspace-migration-runner.service';

@RegisteredWorkspaceCommand('2.77.0', 1798539155098)
@Command({
  name: 'upgrade:2-77:convert-avatar-fields-to-icon',
  description:
    'Turn fields of the former AVATAR type into ICON fields stored as one JSON column',
})
export class ConvertAvatarFieldsToIconCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMigrationRunnerService: WorkspaceMigrationRunnerService,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options,
  }: RunOnWorkspaceArgs): Promise<void> {
    // The field maps cache leaves these fields out until they are converted
    const avatarFields: {
      id: string;
      name: string;
      objectMetadataId: string;
    }[] = await this.dataSource.query(
      `SELECT "id", "name", "objectMetadataId" FROM core."fieldMetadata"
       WHERE "workspaceId" = $1 AND "type" = $2`,
      [workspaceId, LEGACY_AVATAR_FIELD_METADATA_TYPE],
    );

    if (!isNonEmptyArray(avatarFields)) {
      return;
    }

    if (options.dryRun ?? false) {
      this.logger.log(
        `[DRY RUN] Workspace ${workspaceId}: would convert ${avatarFields.length} avatar field(s) to icon fields`,
      );

      return;
    }

    const { flatObjectMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
      ]);
    const schemaName = getWorkspaceSchemaName(workspaceId);
    const statements = avatarFields.flatMap(({ name, objectMetadataId }) =>
      buildConvertAvatarFieldToIconStatements({
        schemaName,
        tableName: computeObjectTargetTable(
          findFlatEntityByIdInFlatEntityMapsOrThrow({
            flatEntityId: objectMetadataId,
            flatEntityMaps: flatObjectMetadataMaps,
          }),
        ),
        fieldName: name,
      }),
    );
    const avatarFieldIds = avatarFields.map(({ id }) => id);

    await this.dataSource.transaction(async (entityManager) => {
      for (const statement of statements) {
        await entityManager.query(statement);
      }

      await entityManager.query(
        `UPDATE core."fieldMetadata" SET "type" = $1, "defaultValue" = NULL WHERE "id" = ANY($2)`,
        [FieldMetadataType.ICON, avatarFieldIds],
      );
      await entityManager.query(
        `UPDATE core."viewFilter" SET "subFieldName" = NULL WHERE "fieldMetadataId" = ANY($1) AND "subFieldName" IS NOT NULL`,
        [avatarFieldIds],
      );
    });

    await this.workspaceMigrationRunnerService.invalidateCache({
      allFlatEntityMapsKeys: [
        'flatFieldMetadataMaps',
        'flatObjectMetadataMaps',
        'flatViewFilterMaps',
      ],
      workspaceId,
    });

    this.logger.log(
      `Workspace ${workspaceId}: converted ${avatarFields.length} avatar field(s) to icon fields`,
    );
  }
}
