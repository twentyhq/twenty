import { InjectDataSource } from '@nestjs/typeorm';

import { Command } from 'nest-commander';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';
import { DataSource } from 'typeorm';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { getStandardFlatEntitiesToCreateOrThrow } from 'src/database/commands/upgrade-version-command/2-10/utils/get-standard-flat-entities-to-create-or-throw.util';
import { isManyToOneFlatFieldMetadata } from 'src/database/commands/upgrade-version-command/2-66/utils/is-many-to-one-flat-field-metadata.util';
import {
  buildCallFieldCollisionRenameUpdates,
  buildCallObjectCollisionRenameUpdates,
} from 'src/database/commands/upgrade-version-command/2-72/utils/build-call-metadata-collision-renames.util';
import { collectCallStandardUniversalIdentifiers } from 'src/database/commands/upgrade-version-command/2-72/utils/collect-call-standard-universal-identifiers.util';
import { releaseForeignKeyNameForColumn } from 'src/database/commands/upgrade-version-command/2-72/utils/release-foreign-key-name-for-column.util';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { computeMorphOrRelationFieldJoinColumnName } from 'src/engine/metadata-modules/field-metadata/utils/compute-morph-or-relation-field-join-column-name.util';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadataOption } from 'src/engine/metadata-modules/flat-field-metadata-option/types/flat-field-metadata-option.type';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { handleIndexChangesDuringFieldUpdate } from 'src/engine/metadata-modules/flat-field-metadata/utils/handle-index-changes-during-field-update.util';
import { type FlatIndexMetadata } from 'src/engine/metadata-modules/flat-index-metadata/types/flat-index-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type FlatPageLayoutTab } from 'src/engine/metadata-modules/flat-page-layout-tab/types/flat-page-layout-tab.type';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { type FlatPageLayout } from 'src/engine/metadata-modules/flat-page-layout/types/flat-page-layout.type';
import { type FlatSearchFieldMetadata } from 'src/engine/metadata-modules/flat-search-field-metadata/types/flat-search-field-metadata.type';
import { computeObjectTargetTable } from 'src/engine/utils/compute-object-target-table.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { computeTwentyStandardApplicationAllFlatEntityMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/twenty-standard-application-all-flat-entity-maps.constant';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

const REQUIRED_OBJECT_NAMES = [
  'callRecording',
  'person',
  'company',
  'opportunity',
  'workspaceMember',
] as const;

@RegisteredWorkspaceCommand('2.72.0', 1796727238881)
@Command({
  name: 'upgrade:2-72:sync-call-standard-objects',
  description:
    'Create the call, callParticipant and callTarget standard objects in existing workspaces',
})
export class SyncCallStandardObjectsCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly applicationService: ApplicationService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    @InjectDataSource() private readonly coreDataSource: DataSource,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options,
  }: RunOnWorkspaceArgs): Promise<void> {
    const isDryRun = options.dryRun ?? false;
    const {
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      flatFieldMetadataOptionMaps,
      flatIndexMaps,
      flatSearchFieldMetadataMaps,
      flatPageLayoutMaps,
      flatPageLayoutTabMaps,
      flatPageLayoutWidgetMaps,
      flatCommandMenuItemMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatObjectMetadataMaps',
      'flatFieldMetadataMaps',
      'flatFieldMetadataOptionMaps',
      'flatIndexMaps',
      'flatSearchFieldMetadataMaps',
      'flatPageLayoutMaps',
      'flatPageLayoutTabMaps',
      'flatPageLayoutWidgetMaps',
      'flatCommandMenuItemMaps',
    ]);
    const missingObjectNames = REQUIRED_OBJECT_NAMES.filter(
      (objectName) =>
        !isDefined(
          flatObjectMetadataMaps.byUniversalIdentifier[
            STANDARD_OBJECTS[objectName].universalIdentifier
          ],
        ),
    );

    if (missingObjectNames.length > 0) {
      this.logger.warn(
        `Skipping call standard objects for workspace ${workspaceId}: missing ${missingObjectNames.join(', ')} metadata`,
      );

      return;
    }

    const { twentyStandardFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );
    const now = new Date().toISOString();
    const { allFlatEntityMaps: standardAllFlatEntityMaps } =
      computeTwentyStandardApplicationAllFlatEntityMaps({
        now,
        workspaceId,
        twentyStandardApplicationId: twentyStandardFlatApplication.id,
      });
    const universalIdentifiers = collectCallStandardUniversalIdentifiers({
      standardAllFlatEntityMaps,
    });
    const allFlatEntityOperationByMetadataName = {
      objectMetadata: {
        flatEntityToCreate:
          getStandardFlatEntitiesToCreateOrThrow<FlatObjectMetadata>({
            standardFlatEntityMaps:
              standardAllFlatEntityMaps.flatObjectMetadataMaps,
            existingFlatEntityMaps: flatObjectMetadataMaps,
            universalIdentifiers: universalIdentifiers.objectMetadata,
          }),
        flatEntityToDelete: [],
        flatEntityToUpdate: [],
      },
      fieldMetadata: {
        flatEntityToCreate:
          getStandardFlatEntitiesToCreateOrThrow<FlatFieldMetadata>({
            standardFlatEntityMaps:
              standardAllFlatEntityMaps.flatFieldMetadataMaps,
            existingFlatEntityMaps: flatFieldMetadataMaps,
            universalIdentifiers: universalIdentifiers.fieldMetadata,
          }),
        flatEntityToDelete: [],
        flatEntityToUpdate: [],
      },
      fieldMetadataOption: {
        flatEntityToCreate:
          getStandardFlatEntitiesToCreateOrThrow<FlatFieldMetadataOption>({
            standardFlatEntityMaps:
              standardAllFlatEntityMaps.flatFieldMetadataOptionMaps,
            existingFlatEntityMaps: flatFieldMetadataOptionMaps,
            universalIdentifiers: universalIdentifiers.fieldMetadataOption,
          }),
        flatEntityToDelete: [],
        flatEntityToUpdate: [],
      },
      index: {
        flatEntityToCreate:
          getStandardFlatEntitiesToCreateOrThrow<FlatIndexMetadata>({
            standardFlatEntityMaps: standardAllFlatEntityMaps.flatIndexMaps,
            existingFlatEntityMaps: flatIndexMaps,
            universalIdentifiers: universalIdentifiers.index,
          }),
        flatEntityToDelete: [],
        flatEntityToUpdate: [],
      },
      searchFieldMetadata: {
        flatEntityToCreate:
          getStandardFlatEntitiesToCreateOrThrow<FlatSearchFieldMetadata>({
            standardFlatEntityMaps:
              standardAllFlatEntityMaps.flatSearchFieldMetadataMaps,
            existingFlatEntityMaps: flatSearchFieldMetadataMaps,
            universalIdentifiers: universalIdentifiers.searchFieldMetadata,
          }),
        flatEntityToDelete: [],
        flatEntityToUpdate: [],
      },
      pageLayout: {
        flatEntityToCreate:
          getStandardFlatEntitiesToCreateOrThrow<FlatPageLayout>({
            standardFlatEntityMaps:
              standardAllFlatEntityMaps.flatPageLayoutMaps,
            existingFlatEntityMaps: flatPageLayoutMaps,
            universalIdentifiers: universalIdentifiers.pageLayout,
          }),
        flatEntityToDelete: [],
        flatEntityToUpdate: [],
      },
      pageLayoutTab: {
        flatEntityToCreate:
          getStandardFlatEntitiesToCreateOrThrow<FlatPageLayoutTab>({
            standardFlatEntityMaps:
              standardAllFlatEntityMaps.flatPageLayoutTabMaps,
            existingFlatEntityMaps: flatPageLayoutTabMaps,
            universalIdentifiers: universalIdentifiers.pageLayoutTab,
          }),
        flatEntityToDelete: [],
        flatEntityToUpdate: [],
      },
      pageLayoutWidget: {
        flatEntityToCreate:
          getStandardFlatEntitiesToCreateOrThrow<FlatPageLayoutWidget>({
            standardFlatEntityMaps:
              standardAllFlatEntityMaps.flatPageLayoutWidgetMaps,
            existingFlatEntityMaps: flatPageLayoutWidgetMaps,
            universalIdentifiers: universalIdentifiers.pageLayoutWidget,
          }),
        flatEntityToDelete: [],
        flatEntityToUpdate: [],
      },
      commandMenuItem: {
        flatEntityToCreate:
          getStandardFlatEntitiesToCreateOrThrow<FlatCommandMenuItem>({
            standardFlatEntityMaps:
              standardAllFlatEntityMaps.flatCommandMenuItemMaps,
            existingFlatEntityMaps: flatCommandMenuItemMaps,
            universalIdentifiers: universalIdentifiers.commandMenuItem,
          }),
        flatEntityToDelete: [],
        flatEntityToUpdate: [],
      },
    };
    const callFlatFieldMetadatasToCreate =
      allFlatEntityOperationByMetadataName.fieldMetadata.flatEntityToCreate;
    const objectRenameUpdates = buildCallObjectCollisionRenameUpdates({
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      flatIndexMaps,
      callFlatObjectMetadatasToCreate:
        allFlatEntityOperationByMetadataName.objectMetadata.flatEntityToCreate,
      now,
    });
    const fieldRenameUpdates = buildCallFieldCollisionRenameUpdates({
      flatFieldMetadataMaps,
      callFlatFieldMetadatasToCreate,
      now,
    });
    const createOperationCount = Object.values(
      allFlatEntityOperationByMetadataName,
    ).reduce(
      (count, operations) => count + operations.flatEntityToCreate.length,
      0,
    );
    const totalOperationCount =
      objectRenameUpdates.length +
      fieldRenameUpdates.length +
      createOperationCount;

    if (totalOperationCount === 0) {
      this.logger.log(
        `Call standard objects already exist for workspace ${workspaceId}, skipping`,
      );

      return;
    }

    if (isDryRun) {
      this.logger.log(
        `[DRY RUN] Would rename ${objectRenameUpdates.length} object and ${fieldRenameUpdates.length} field collision(s), then create ${createOperationCount} call metadata entities for workspace ${workspaceId}`,
      );

      return;
    }

    for (const flatObjectMetadata of objectRenameUpdates) {
      await this.renameCollidingMetadataOrThrow({
        workspaceId,
        applicationUniversalIdentifier:
          flatObjectMetadata.applicationUniversalIdentifier,
        allFlatEntityOperationByMetadataName: {
          objectMetadata: {
            flatEntityToCreate: [],
            flatEntityToDelete: [],
            flatEntityToUpdate: [flatObjectMetadata],
          },
        },
      });
    }

    for (const flatFieldMetadata of fieldRenameUpdates) {
      await this.renameCollidingField({ workspaceId, flatFieldMetadata });
    }

    await this.releaseCallRelationForeignKeyNames({
      workspaceId,
      flatObjectMetadataMaps,
      callFlatFieldMetadatasToCreate,
    });

    if (createOperationCount > 0) {
      const result =
        await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunLegacyWorkspaceMigration(
          {
            shouldDeferActions: false,
            allFlatEntityOperationByMetadataName,
            workspaceId,
            isSystemBuild: true,
            applicationUniversalIdentifier:
              twentyStandardFlatApplication.universalIdentifier,
          },
        );

      if (result.status === 'fail') {
        throw new WorkspaceMigrationBuilderException(
          result,
          `Failed to create the call standard objects for workspace ${workspaceId}`,
        );
      }
    }

    this.logger.log(
      `Created ${createOperationCount} call metadata entities for workspace ${workspaceId}`,
    );
  }

  private async releaseCallRelationForeignKeyNames({
    workspaceId,
    flatObjectMetadataMaps,
    callFlatFieldMetadatasToCreate,
  }: {
    workspaceId: string;
    flatObjectMetadataMaps: Pick<
      FlatEntityMaps<FlatObjectMetadata>,
      'byUniversalIdentifier'
    >;
    callFlatFieldMetadatasToCreate: FlatFieldMetadata[];
  }): Promise<void> {
    for (const callFlatFieldMetadata of callFlatFieldMetadatasToCreate) {
      const flatObjectMetadata =
        flatObjectMetadataMaps.byUniversalIdentifier[
          callFlatFieldMetadata.objectMetadataUniversalIdentifier
        ];

      if (
        !isDefined(flatObjectMetadata) ||
        !isManyToOneFlatFieldMetadata(callFlatFieldMetadata)
      ) {
        continue;
      }

      const tableName = computeObjectTargetTable(flatObjectMetadata);
      const columnName = computeMorphOrRelationFieldJoinColumnName({
        name: callFlatFieldMetadata.name,
      });
      const hasReleasedForeignKeyName = await releaseForeignKeyNameForColumn({
        dataSource: this.coreDataSource,
        schemaName: getWorkspaceSchemaName(workspaceId),
        tableName,
        columnName,
      });

      if (hasReleasedForeignKeyName) {
        this.logger.log(
          `Renamed the foreign key holding the ${tableName}.${columnName} name for workspace ${workspaceId}`,
        );
      }
    }
  }

  private async renameCollidingField({
    workspaceId,
    flatFieldMetadata,
  }: {
    workspaceId: string;
    flatFieldMetadata: FlatFieldMetadata;
  }): Promise<void> {
    const { flatObjectMetadataMaps, flatFieldMetadataMaps, flatIndexMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
        'flatFieldMetadataMaps',
        'flatIndexMaps',
      ]);
    const indexChanges = handleIndexChangesDuringFieldUpdate({
      fromFlatFieldMetadata: findFlatEntityByIdInFlatEntityMapsOrThrow({
        flatEntityMaps: flatFieldMetadataMaps,
        flatEntityId: flatFieldMetadata.id,
      }),
      toFlatFieldMetadata: flatFieldMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      flatIndexMaps,
    });

    if (indexChanges.status === 'fail') {
      throw new Error(
        `Failed to compute the index renames of field ${flatFieldMetadata.name} for workspace ${workspaceId}`,
      );
    }

    await this.renameCollidingMetadataOrThrow({
      workspaceId,
      applicationUniversalIdentifier:
        flatFieldMetadata.applicationUniversalIdentifier,
      allFlatEntityOperationByMetadataName: {
        fieldMetadata: {
          flatEntityToCreate: [],
          flatEntityToDelete: [],
          flatEntityToUpdate: [flatFieldMetadata],
        },
        index: {
          flatEntityToCreate: [],
          flatEntityToDelete: [],
          flatEntityToUpdate: indexChanges.result.flatIndexMetadatasToUpdate,
        },
      },
    });
  }

  // Collisions are custom metadata: the side-effect path keeps their companions in sync
  private async renameCollidingMetadataOrThrow({
    workspaceId,
    applicationUniversalIdentifier,
    allFlatEntityOperationByMetadataName,
  }: {
    workspaceId: string;
    applicationUniversalIdentifier: string;
    allFlatEntityOperationByMetadataName: Parameters<
      WorkspaceMigrationValidateBuildAndRunService['validateBuildAndRunWorkspaceMigration']
    >[0]['allFlatEntityOperationByMetadataName'];
  }): Promise<void> {
    const result =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          shouldDeferActions: false,
          allFlatEntityOperationByMetadataName,
          workspaceId,
          isSystemBuild: true,
          applicationUniversalIdentifier,
        },
      );

    if (result.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        result,
        `Failed to rename a call metadata collision for workspace ${workspaceId}`,
      );
    }
  }
}
