import { Command } from 'nest-commander';
import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';
import { type QueryRunner } from 'typeorm';
import { v4 } from 'uuid';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { ChannelVisibilityRoleWideAccessRevokeService } from 'src/engine/permissions/channel-visibility/services/channel-visibility-role-wide-access-revoke.service';
import { ChannelVisibilityRuleSyncService } from 'src/engine/permissions/channel-visibility/services/channel-visibility-rule-sync.service';
import { IS_PRIVATE_COLUMN_NAME } from 'src/engine/permissions/private-record/constants/is-private-column-name.constant';
import { RecordAccessGroupWriteService } from 'src/engine/permissions/record-access-group-write.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { computeTwentyStandardApplicationAllFlatEntityMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/twenty-standard-application-all-flat-entity-maps.constant';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';
import { escapeIdentifier } from 'src/engine/workspace-manager/workspace-migration/utils/remove-sql-injection.util';
import { getWorkspaceSchemaContextForMigration } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/get-workspace-schema-context-for-migration.util';

const {
  agentChatThread,
  agentChatThreadParticipant,
  agentChatThreadTarget,
  agentTurn,
  agentMessage,
  agentMessagePart,
  agentMessageReaction,
  workspaceMember,
} = STANDARD_OBJECTS;

const SHARED_CHAT_OBJECT_UNIVERSAL_IDENTIFIERS = [
  agentChatThread.universalIdentifier,
  agentChatThreadParticipant.universalIdentifier,
  agentTurn.universalIdentifier,
  agentMessage.universalIdentifier,
  agentMessagePart.universalIdentifier,
  agentMessageReaction.universalIdentifier,
];

// Writes every member's chat rules before chats stop being private and user
// roles lose their role wide access to chats, so no member loses a chat in between
@RegisteredWorkspaceCommand('2.69.0', 1796493299295)
@Command({
  name: 'upgrade:2-69:reach-chat-threads-through-participant-rules',
  description:
    'Reach chat threads through rules on their participants and channels instead of private records and shares',
})
export class ReachChatThreadsThroughParticipantRulesCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly channelVisibilityRuleSyncService: ChannelVisibilityRuleSyncService,
    private readonly channelVisibilityRoleWideAccessRevokeService: ChannelVisibilityRoleWideAccessRevokeService,
    private readonly recordAccessGroupWriteService: RecordAccessGroupWriteService,
    private readonly applicationService: ApplicationService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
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

    const { flatObjectMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
      ]);
    const findObject = (universalIdentifier: string) =>
      flatObjectMetadataMaps.byUniversalIdentifier[universalIdentifier];
    const threadObject = findObject(agentChatThread.universalIdentifier);
    const participantObject = findObject(
      agentChatThreadParticipant.universalIdentifier,
    );
    const workspaceMemberObject = findObject(
      workspaceMember.universalIdentifier,
    );

    if (
      !isDefined(threadObject) ||
      !isDefined(participantObject) ||
      !isDefined(workspaceMemberObject)
    ) {
      return;
    }

    if (options.dryRun) {
      this.logger.log(
        `[DRY RUN] Workspace ${workspaceId}: would move chat threads to participant rules`,
      );
      await this.channelVisibilityRoleWideAccessRevokeService.revokeRoleWideAccessToAgentChatObjects(
        { workspaceId, isDryRun: true },
      );

      return;
    }

    await this.addThreadRecordTargetsRelatedRecordPath(workspaceId);
    await this.channelVisibilityRuleSyncService.syncWorkspace(workspaceId);

    const schemaName = getWorkspaceSchemaName(workspaceId);
    const buildTableExpression = (flatObjectMetadata: FlatObjectMetadata) =>
      `${escapeIdentifier(schemaName)}.${escapeIdentifier(
        getWorkspaceSchemaContextForMigration({
          workspaceId,
          objectMetadata: flatObjectMetadata,
        }).tableName,
      )}`;
    const sharedChatObjects = SHARED_CHAT_OBJECT_UNIVERSAL_IDENTIFIERS.map(
      findObject,
    ).filter(isDefined);
    const queryRunner = dataSource.createQueryRunner('master');
    let isQueryRunnerConnected = false;

    try {
      await queryRunner.connect();
      isQueryRunnerConnected = true;
      await queryRunner.startTransaction();

      const recordShareTable = await this.findRecordShareTableExpression({
        queryRunner,
        schemaName,
      });

      if (isDefined(recordShareTable)) {
        // Members a chat was shared with take part in it, filed under done
        await queryRunner.query(
          `INSERT INTO ${buildTableExpression(participantObject)} ("threadId", "workspaceMemberId", "lastReadAt", "archivedAt", "isSubscribed")
           SELECT DISTINCT ON (share."recordId", share."principalId") share."recordId", share."principalId", thread."lastActivityAt", now(), false
           FROM ${recordShareTable} share
           JOIN ${buildTableExpression(threadObject)} thread ON thread.id = share."recordId"
           JOIN ${buildTableExpression(workspaceMemberObject)} member ON member.id = share."principalId" AND member."deletedAt" IS NULL
           WHERE share."objectMetadataId" = $1 AND share."principalType" = 'WORKSPACE_MEMBER'
           ON CONFLICT ("threadId", "workspaceMemberId") DO NOTHING`,
          [threadObject.id],
        );
        await queryRunner.query(
          `DELETE FROM ${recordShareTable} WHERE "objectMetadataId" = ANY($1::uuid[])`,
          [sharedChatObjects.map(({ id }) => id)],
        );
      }

      for (const flatObjectMetadata of sharedChatObjects) {
        await queryRunner.query(
          `UPDATE ${buildTableExpression(flatObjectMetadata)} SET ${escapeIdentifier(IS_PRIVATE_COLUMN_NAME)} = false WHERE ${escapeIdentifier(IS_PRIVATE_COLUMN_NAME)}`,
        );
      }

      await queryRunner.commitTransaction();
    } catch (error) {
      if (queryRunner.isTransactionActive) {
        await queryRunner.rollbackTransaction();
      }

      throw error;
    } finally {
      if (isQueryRunnerConnected) {
        await queryRunner.release();
      }
    }

    await this.channelVisibilityRoleWideAccessRevokeService.revokeRoleWideAccessToAgentChatObjects(
      { workspaceId },
    );
    await this.recordAccessGroupWriteService.planObjectsRecompute({
      workspaceId,
      objectMetadataIds: [
        ...sharedChatObjects.map(({ id }) => id),
        findObject(agentChatThreadTarget.universalIdentifier)?.id,
      ].filter(isDefined),
    });
  }

  private async addThreadRecordTargetsRelatedRecordPath(
    workspaceId: string,
  ): Promise<void> {
    const recordTargetsFieldUniversalIdentifier =
      agentChatThread.fields.recordTargets.universalIdentifier;
    const { flatFieldMetadataMaps, flatRelatedRecordPathMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatFieldMetadataMaps',
        'flatRelatedRecordPathMaps',
      ]);
    const isPathExisting = Object.values(
      flatRelatedRecordPathMaps.byUniversalIdentifier,
    ).some(
      (flatRelatedRecordPath) =>
        flatRelatedRecordPath?.firstFieldMetadataUniversalIdentifier ===
          recordTargetsFieldUniversalIdentifier &&
        !isDefined(flatRelatedRecordPath.secondFieldMetadataUniversalIdentifier),
    );

    if (
      isPathExisting ||
      !(
        flatFieldMetadataMaps.byUniversalIdentifier[
          recordTargetsFieldUniversalIdentifier
        ]?.isActive ?? false
      )
    ) {
      return;
    }

    const standardFlatRelatedRecordPath = Object.values(
      computeTwentyStandardApplicationAllFlatEntityMaps({
        now: new Date().toISOString(),
        workspaceId: v4(),
        twentyStandardApplicationId: v4(),
      }).allFlatEntityMaps.flatRelatedRecordPathMaps.byUniversalIdentifier,
    ).find(
      (flatRelatedRecordPath) =>
        flatRelatedRecordPath?.firstFieldMetadataUniversalIdentifier ===
          recordTargetsFieldUniversalIdentifier &&
        !isDefined(flatRelatedRecordPath.secondFieldMetadataUniversalIdentifier),
    );

    if (!isDefined(standardFlatRelatedRecordPath)) {
      return;
    }

    const { twentyStandardFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );
    const flatRelatedRecordPathToCreate = {
      ...standardFlatRelatedRecordPath,
      id: v4(),
      workspaceId,
      applicationId: twentyStandardFlatApplication.id,
    };
    const result =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunLegacyWorkspaceMigration(
        {
          workspaceId,
          isSystemBuild: true,
          applicationUniversalIdentifier:
            TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
          allFlatEntityOperationByMetadataName: {
            relatedRecordPath: {
              flatEntityToCreate: [flatRelatedRecordPathToCreate],
              flatEntityToDelete: [],
              flatEntityToUpdate: [],
            },
          },
        },
      );

    if (result.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        result,
        `Failed to add the chat record targets related record path for workspace ${workspaceId}`,
      );
    }
  }

  private async findRecordShareTableExpression({
    queryRunner,
    schemaName,
  }: {
    queryRunner: QueryRunner;
    schemaName: string;
  }): Promise<string | null> {
    const tableExpression = `${escapeIdentifier(schemaName)}.${escapeIdentifier('recordShare')}`;
    const [{ tableExists }] = await queryRunner.query(
      `SELECT to_regclass($1) IS NOT NULL AS "tableExists"`,
      [tableExpression],
    );

    return tableExists ? tableExpression : null;
  }
}
