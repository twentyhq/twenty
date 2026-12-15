import { Command } from 'nest-commander';
import {
  type CompositeProperty,
  FieldMetadataType,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { type CompositeFieldMetadataType } from 'src/engine/metadata-modules/field-metadata/types/composite-field-metadata-type.type';
import {
  computeColumnName,
  computeCompositeColumnName,
} from 'src/engine/metadata-modules/field-metadata/utils/compute-column-name.util';
import { getCompositePropertiesWithColumns } from 'src/engine/metadata-modules/field-metadata/utils/get-composite-properties-with-columns.util';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { isCompositeFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-composite-flat-field-metadata.util';
import { isMorphOrRelationFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';
import { WorkspaceSchemaManagerService } from 'src/engine/twenty-orm/workspace-schema-manager/workspace-schema-manager.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { generateCompositeColumnDefinition } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/generate-column-definitions.util';
import { getWorkspaceSchemaContextForMigration } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/get-workspace-schema-context-for-migration.util';

const CATEGORY_COMPOSITE_PROPERTIES_BY_FIELD_TYPE: Partial<
  Record<FieldMetadataType, CompositeProperty[]>
> = {
  [FieldMetadataType.PHONES]: [
    {
      name: 'primaryPhoneCategory',
      type: FieldMetadataType.TEXT,
      hidden: false,
      isRequired: false,
    },
  ],
  [FieldMetadataType.EMAILS]: [
    {
      name: 'primaryEmailCategory',
      type: FieldMetadataType.TEXT,
      hidden: false,
      isRequired: false,
    },
    {
      name: 'additionalEmailCategories',
      type: FieldMetadataType.RAW_JSON,
      hidden: false,
      isRequired: false,
    },
  ],
};

const computeFieldColumnNames = (flatFieldMetadata: FlatFieldMetadata) => {
  if (isCompositeFlatFieldMetadata(flatFieldMetadata)) {
    return getCompositePropertiesWithColumns(flatFieldMetadata.type).map(
      (property) => computeCompositeColumnName(flatFieldMetadata.name, property),
    );
  }

  if (isMorphOrRelationFlatFieldMetadata(flatFieldMetadata)) {
    return isDefined(flatFieldMetadata.settings?.joinColumnName)
      ? [flatFieldMetadata.settings.joinColumnName]
      : [];
  }

  return [computeColumnName(flatFieldMetadata.name)];
};

@RegisteredWorkspaceCommand('2.73.0', 1797346284931)
@Command({
  name: 'upgrade:2-73:add-phone-and-email-category-columns',
  description:
    'Add the category columns of every phones and emails field, before their composite types declare them',
})
export class AddPhoneAndEmailCategoryColumnsCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceSchemaManagerService: WorkspaceSchemaManagerService,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options,
    dataSource,
  }: RunOnWorkspaceArgs): Promise<void> {
    if (!isDefined(dataSource)) {
      return;
    }

    const { flatObjectMetadataMaps, flatFieldMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
        'flatFieldMetadataMaps',
      ]);

    const flatFieldMetadatas = Object.values(
      flatFieldMetadataMaps.byUniversalIdentifier,
    ).filter(isDefined);

    const categoryFields = flatFieldMetadatas.filter((flatFieldMetadata) =>
      isDefined(
        CATEGORY_COMPOSITE_PROPERTIES_BY_FIELD_TYPE[flatFieldMetadata.type],
      ),
    );

    if (categoryFields.length === 0) {
      return;
    }

    if (options.dryRun) {
      this.logger.log(
        `[DRY RUN] Workspace ${workspaceId}: add category columns to ${categoryFields.length} phones and emails fields`,
      );

      return;
    }

    const queryRunner = dataSource.createQueryRunner();

    await queryRunner.connect();

    try {
      for (const categoryField of categoryFields) {
        const flatObjectMetadata = findFlatEntityByIdInFlatEntityMapsOrThrow({
          flatEntityMaps: flatObjectMetadataMaps,
          flatEntityId: categoryField.objectMetadataId,
        });

        const columnNamesOfOtherFields = new Set(
          flatFieldMetadatas
            .filter(
              (flatFieldMetadata) =>
                flatFieldMetadata.objectMetadataId ===
                  categoryField.objectMetadataId &&
                flatFieldMetadata.id !== categoryField.id,
            )
            .flatMap(computeFieldColumnNames),
        );

        const columnDefinitions = (
          CATEGORY_COMPOSITE_PROPERTIES_BY_FIELD_TYPE[categoryField.type] ?? []
        ).map((compositeProperty) =>
          generateCompositeColumnDefinition({
            compositeProperty,
            parentFlatFieldMetadata:
              categoryField as FlatFieldMetadata<CompositeFieldMetadataType>,
            flatObjectMetadata,
            workspaceId,
          }),
        );

        const collidingColumn = columnDefinitions.find((columnDefinition) =>
          columnNamesOfOtherFields.has(columnDefinition.name),
        );

        if (isDefined(collidingColumn)) {
          throw new Error(
            `Column ${collidingColumn.name} of ${flatObjectMetadata.nameSingular}.${categoryField.name} is already used by another field in workspace ${workspaceId}`,
          );
        }

        const { schemaName, tableName } = getWorkspaceSchemaContextForMigration(
          { workspaceId, objectMetadata: flatObjectMetadata },
        );

        await this.workspaceSchemaManagerService.columnManager.addColumns({
          queryRunner,
          schemaName,
          tableName,
          columnDefinitions,
          shouldSkipExistingColumns: true,
        });
      }
    } finally {
      await queryRunner.release();
    }
  }
}
