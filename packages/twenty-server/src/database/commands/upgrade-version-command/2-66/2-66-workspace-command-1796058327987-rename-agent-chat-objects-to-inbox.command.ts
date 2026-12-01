import { Command } from 'nest-commander';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';
import { type DataSource } from 'typeorm';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { EMPTY_INBOX_RENAME_FLAT_ENTITIES_TO_UPDATE } from 'src/database/commands/upgrade-version-command/2-66/constants/empty-inbox-rename-flat-entities-to-update.constant';
import { INBOX_OBJECT_NAMING_FEATURE_FLAG_KEY } from 'src/database/commands/upgrade-version-command/2-66/constants/inbox-object-naming-feature-flag-key.constant';
import { InboxRenameMigrationService } from 'src/database/commands/upgrade-version-command/2-66/services/inbox-rename-migration.service';
import { type InboxRenameFlatEntitiesToUpdate } from 'src/database/commands/upgrade-version-command/2-66/types/inbox-rename-flat-entities-to-update.type';
import { type InboxRenameFlatEntityMaps } from 'src/database/commands/upgrade-version-command/2-66/types/inbox-rename-flat-entity-maps.type';
import { buildInboxCommandMenuItemExpressionUpdates } from 'src/database/commands/upgrade-version-command/2-66/utils/build-inbox-command-menu-item-expression-updates.util';
import { buildInboxFlatObjectMetadataUpdates } from 'src/database/commands/upgrade-version-command/2-66/utils/build-inbox-flat-object-metadata-updates.util';
import { buildInboxIndexRenames } from 'src/database/commands/upgrade-version-command/2-66/utils/build-inbox-index-renames.util';
import { buildInboxNameCollisionFlatFieldMetadataUpdates } from 'src/database/commands/upgrade-version-command/2-66/utils/build-inbox-name-collision-flat-field-metadata-updates.util';
import { buildInboxNameCollisionFlatObjectMetadataUpdates } from 'src/database/commands/upgrade-version-command/2-66/utils/build-inbox-name-collision-flat-object-metadata-updates.util';
import { buildInboxRelationFlatFieldMetadataUpdates } from 'src/database/commands/upgrade-version-command/2-66/utils/build-inbox-relation-flat-field-metadata-updates.util';
import { getInboxRenameFlatEntityName } from 'src/database/commands/upgrade-version-command/2-66/utils/get-inbox-rename-flat-entity-name.util';
import { groupInboxRenameFlatEntitiesByApplication } from 'src/database/commands/upgrade-version-command/2-66/utils/group-inbox-rename-flat-entities-by-application.util';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type RenameStepArgs = {
  workspaceId: string;
  isDryRun: boolean;
};

@RegisteredWorkspaceCommand('2.66.0', 1796058327987)
@Command({
  name: 'upgrade:2-66:rename-agent-chat-objects-to-inbox',
  description:
    'Rename the agent chat objects and their relation fields to the inbox prefix, then turn the inbox object naming flag on',
})
export class RenameAgentChatObjectsToInboxCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly featureFlagService: FeatureFlagService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly inboxRenameMigrationService: InboxRenameMigrationService,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    dataSource,
    options,
  }: RunOnWorkspaceArgs): Promise<void> {
    const { flatObjectMetadataMaps } =
      await this.loadFlatEntityMaps(workspaceId);

    const hasAgentChatObjects = isDefined(
      flatObjectMetadataMaps.byUniversalIdentifier[
        STANDARD_OBJECTS.agentChatThread.universalIdentifier
      ],
    );

    if (!hasAgentChatObjects || !isDefined(dataSource)) {
      this.logger.log(
        `Workspace ${workspaceId}: no agent chat objects or no data source, skipping`,
      );

      return;
    }

    const stepArgs = { workspaceId, isDryRun: options.dryRun ?? false };
    const now = new Date().toISOString();

    await this.updateFlatEntitiesAsTheirApplications({
      ...stepArgs,
      description: 'moving colliding object(s) aside as',
      buildFlatEntitiesToUpdate: ({
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
        flatIndexMaps,
      }) => ({
        ...EMPTY_INBOX_RENAME_FLAT_ENTITIES_TO_UPDATE,
        objectMetadata: buildInboxNameCollisionFlatObjectMetadataUpdates({
          flatObjectMetadataMaps,
          flatFieldMetadataMaps,
          flatIndexMaps,
          now,
        }),
      }),
    });

    await this.updateFlatEntitiesAsTheirApplications({
      ...stepArgs,
      description: 'moving colliding field(s) aside as',
      buildFlatEntitiesToUpdate: ({ flatFieldMetadataMaps }) => ({
        ...EMPTY_INBOX_RENAME_FLAT_ENTITIES_TO_UPDATE,
        fieldMetadata: buildInboxNameCollisionFlatFieldMetadataUpdates({
          flatFieldMetadataMaps,
          inboxRelationFlatFieldMetadataUpdates:
            buildInboxRelationFlatFieldMetadataUpdates({
              flatFieldMetadataMaps,
              now,
            }),
          now,
        }),
      }),
    });

    await this.renameIndexes({ ...stepArgs, dataSource });

    await this.updateFlatEntitiesAsTheirApplications({
      ...stepArgs,
      description:
        'renaming agent chat objects, relation fields and command menu expressions to',
      buildFlatEntitiesToUpdate: ({
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
        flatCommandMenuItemMaps,
      }) => ({
        objectMetadata: buildInboxFlatObjectMetadataUpdates({
          flatObjectMetadataMaps,
          now,
        }),
        fieldMetadata: buildInboxRelationFlatFieldMetadataUpdates({
          flatFieldMetadataMaps,
          now,
        }),
        commandMenuItem: buildInboxCommandMenuItemExpressionUpdates({
          flatCommandMenuItemMaps,
          now,
        }),
      }),
      afterObjectMetadataUpdates: () => this.enableInboxObjectNaming(stepArgs),
    });
  }

  private async loadFlatEntityMaps(
    workspaceId: string,
  ): Promise<InboxRenameFlatEntityMaps> {
    return this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatObjectMetadataMaps',
      'flatFieldMetadataMaps',
      'flatIndexMaps',
      'flatCommandMenuItemMaps',
    ]);
  }

  private async updateFlatEntitiesAsTheirApplications({
    workspaceId,
    isDryRun,
    description,
    buildFlatEntitiesToUpdate,
    afterObjectMetadataUpdates,
  }: RenameStepArgs & {
    description: string;
    buildFlatEntitiesToUpdate: (
      flatEntityMaps: InboxRenameFlatEntityMaps,
    ) => InboxRenameFlatEntitiesToUpdate;
    afterObjectMetadataUpdates?: () => Promise<void>;
  }): Promise<void> {
    const flatEntitiesToUpdate = buildFlatEntitiesToUpdate(
      await this.loadFlatEntityMaps(workspaceId),
    );
    const flatEntityNames = [
      ...flatEntitiesToUpdate.objectMetadata,
      ...flatEntitiesToUpdate.fieldMetadata,
      ...flatEntitiesToUpdate.commandMenuItem,
    ].map(getInboxRenameFlatEntityName);

    if (flatEntityNames.length > 0) {
      this.logger.log(
        `${isDryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: ${description} ${flatEntityNames.join(', ')}`,
      );
    }

    const applicationFlatEntitiesToUpdate = isDryRun
      ? []
      : groupInboxRenameFlatEntitiesByApplication(flatEntitiesToUpdate);

    for (const applicationFlatEntities of applicationFlatEntitiesToUpdate.filter(
      ({ flatEntitiesToUpdate }) =>
        flatEntitiesToUpdate.objectMetadata.length > 0,
    )) {
      await this.inboxRenameMigrationService.updateFlatEntitiesAsApplicationOrThrow(
        {
          workspaceId,
          ...applicationFlatEntities,
        },
      );
    }

    await afterObjectMetadataUpdates?.();

    for (const applicationFlatEntities of applicationFlatEntitiesToUpdate.filter(
      ({ flatEntitiesToUpdate }) =>
        flatEntitiesToUpdate.objectMetadata.length === 0,
    )) {
      await this.inboxRenameMigrationService.updateFlatEntitiesAsApplicationOrThrow(
        {
          workspaceId,
          ...applicationFlatEntities,
        },
      );
    }
  }

  private async renameIndexes({
    workspaceId,
    isDryRun,
    dataSource,
  }: RenameStepArgs & { dataSource: DataSource }): Promise<void> {
    const { flatObjectMetadataMaps, flatFieldMetadataMaps, flatIndexMaps } =
      await this.loadFlatEntityMaps(workspaceId);

    const inboxIndexRenames = buildInboxIndexRenames({
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      flatIndexMaps,
      inboxRelationFlatFieldMetadataUpdates:
        buildInboxRelationFlatFieldMetadataUpdates({
          flatFieldMetadataMaps,
          now: new Date().toISOString(),
        }),
    });

    if (inboxIndexRenames.length === 0) {
      return;
    }

    this.logger.log(
      `${isDryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: renaming ${inboxIndexRenames.length} index(es) ${inboxIndexRenames
        .map(({ fromName, toName }) => `${fromName} -> ${toName}`)
        .join(', ')}`,
    );

    if (isDryRun) {
      return;
    }

    await this.inboxRenameMigrationService.applyInboxIndexRenames({
      dataSource,
      workspaceId,
      inboxIndexRenames,
    });
  }

  private async enableInboxObjectNaming({
    workspaceId,
    isDryRun,
  }: RenameStepArgs): Promise<void> {
    const { featureFlagsMap } = await this.workspaceCacheService.getOrRecompute(
      workspaceId,
      ['featureFlagsMap'],
    );

    if (featureFlagsMap[INBOX_OBJECT_NAMING_FEATURE_FLAG_KEY]) {
      return;
    }

    this.logger.log(
      `${isDryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: enabling ${INBOX_OBJECT_NAMING_FEATURE_FLAG_KEY}`,
    );

    if (isDryRun) {
      return;
    }

    await this.featureFlagService.enableFeatureFlags(
      [INBOX_OBJECT_NAMING_FEATURE_FLAG_KEY],
      workspaceId,
    );
  }
}
