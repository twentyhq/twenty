import { Command } from 'nest-commander';
import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { type FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { AgentChatRecordTargetsPathService } from 'src/database/commands/upgrade-version-command/2-72/services/agent-chat-record-targets-path.service';
import { AgentChatShareToParticipantService } from 'src/database/commands/upgrade-version-command/2-72/services/agent-chat-share-to-participant.service';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { fromCommandMenuItemExpressionsToConditionalRules } from 'src/engine/metadata-modules/flat-command-menu-item/utils/from-command-menu-item-expressions-to-conditional-rules.util';
import { AgentChatRoleWideAccessService } from 'src/engine/permissions/agent-chat-thread-access/services/agent-chat-role-wide-access.service';
import { getApplicationBaseAccessRolePrincipals } from 'src/engine/permissions/principal-base-access-role/utils/get-application-base-access-role-principals.util';
import { AgentChatThreadRuleSyncService } from 'src/engine/permissions/agent-chat-thread-access/services/agent-chat-thread-rule-sync.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { STANDARD_COMMAND_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-command-menu-item.constant';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

const RULE_ACCESS_FEATURE_FLAG_KEY =
  'IS_AGENT_CHAT_RULE_ACCESS_ENABLED' as FeatureFlagKey;

const SHARE_COMMAND_EXPRESSION_BEFORE_RULES =
  'numberOfSelectedRecords == 1 and noneDefined(selectedRecords, "deletedAt") and noneEquals(selectedRecords, "conversationType", "DIRECT_MESSAGE")';

const SHARE_COMMAND_EXPRESSIONS_TO_HIDE = [
  SHARE_COMMAND_EXPRESSION_BEFORE_RULES,
  `${SHARE_COMMAND_EXPRESSION_BEFORE_RULES} and not featureFlags.${RULE_ACCESS_FEATURE_FLAG_KEY}`,
];

@RegisteredWorkspaceCommand('2.72.0', 1797067592000)
@Command({
  name: 'upgrade:2-72:switch-remaining-workspaces-to-chat-access-rules',
  description:
    'Let members reach chats through access rules on workspaces still on record shares, and hide the chat Share command',
})
export class SwitchRemainingWorkspacesToChatAccessRulesCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly recordTargetsPathService: AgentChatRecordTargetsPathService,
    private readonly agentChatThreadRuleSyncService: AgentChatThreadRuleSyncService,
    private readonly agentChatRoleWideAccessService: AgentChatRoleWideAccessService,
    private readonly shareToParticipantService: AgentChatShareToParticipantService,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options: { dryRun: isDryRun = false },
  }: RunOnWorkspaceArgs): Promise<void> {
    await this.hideShareCommand({ workspaceId, isDryRun });

    const {
      featureFlagsMap,
      flatObjectMetadataMaps,
      flatApplicationMaps,
      flatRoleTargetByApplicationIdMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'featureFlagsMap',
      'flatObjectMetadataMaps',
      'flatApplicationMaps',
      'flatRoleTargetByApplicationIdMaps',
    ]);
    const hasChatAccessObjects = [
      STANDARD_OBJECTS.agentChatThread.universalIdentifier,
      STANDARD_OBJECTS.workspaceMember.universalIdentifier,
    ].every((universalIdentifier) =>
      isDefined(flatObjectMetadataMaps.byUniversalIdentifier[universalIdentifier]),
    );

    if (!hasChatAccessObjects) {
      return;
    }

    if (featureFlagsMap[RULE_ACCESS_FEATURE_FLAG_KEY]) {
      const hasApplicationPrincipals =
        getApplicationBaseAccessRolePrincipals({
          flatApplicationMaps,
          flatRoleTargetByApplicationIdMaps,
        }).length > 0;

      if (hasApplicationPrincipals && !isDryRun) {
        await this.agentChatThreadRuleSyncService.syncWorkspace(workspaceId);
      }

      return;
    }

    this.logger.log(
      `${isDryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: switching chats to access rules`,
    );

    await this.recordTargetsPathService.addMissingPathOrThrow({
      workspaceId,
      isDryRun,
    });

    if (!isDryRun) {
      await this.agentChatThreadRuleSyncService.syncWorkspace(workspaceId);
    }

    await this.agentChatRoleWideAccessService.revokeOrThrow({
      workspaceId,
      isDryRun,
    });

    if (isDryRun) {
      return;
    }

    const movedThreadCount =
      await this.shareToParticipantService.moveSharesToParticipants(
        workspaceId,
      );

    this.logger.log(
      `Workspace ${workspaceId}: moved the shares of ${movedThreadCount} chats to participants`,
    );
  }

  private async hideShareCommand({
    workspaceId,
    isDryRun,
  }: {
    workspaceId: string;
    isDryRun: boolean;
  }): Promise<void> {
    const { universalIdentifier, conditionalAvailabilityExpression } =
      STANDARD_COMMAND_MENU_ITEMS.shareRecord;
    const { flatCommandMenuItemMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatCommandMenuItemMaps',
      ]);
    const shareCommandMenuItem =
      flatCommandMenuItemMaps.byUniversalIdentifier[universalIdentifier];

    if (
      !isDefined(shareCommandMenuItem) ||
      !SHARE_COMMAND_EXPRESSIONS_TO_HIDE.some(
        (expression) =>
          expression === shareCommandMenuItem.conditionalAvailabilityExpression,
      )
    ) {
      return;
    }

    this.logger.log(
      `${isDryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: hiding the chat Share command`,
    );

    if (isDryRun) {
      return;
    }

    const result =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunLegacyWorkspaceMigration(
        {
          shouldDeferActions: false,
          isSystemBuild: true,
          workspaceId,
          applicationUniversalIdentifier:
            TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
          allFlatEntityOperationByMetadataName: {
            commandMenuItem: {
              flatEntityToCreate: [],
              flatEntityToDelete: [],
              flatEntityToUpdate: [
                {
                  ...shareCommandMenuItem,
                  conditionalAvailabilityExpression,
                  ...fromCommandMenuItemExpressionsToConditionalRules({
                    conditionalAvailabilityExpression,
                    conditionalPinnedExpression:
                      shareCommandMenuItem.conditionalPinnedExpression,
                  }),
                  updatedAt: new Date().toISOString(),
                },
              ],
            },
          },
        },
      );

    if (result.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        result,
        `Failed to hide the chat Share command for workspace ${workspaceId}`,
      );
    }
  }
}
