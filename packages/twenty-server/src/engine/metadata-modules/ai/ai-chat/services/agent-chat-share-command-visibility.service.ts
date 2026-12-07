import { Injectable, Logger } from '@nestjs/common';

import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';

import { fromCommandMenuItemExpressionsToConditionalRules } from 'src/engine/metadata-modules/flat-command-menu-item/utils/from-command-menu-item-expressions-to-conditional-rules.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { STANDARD_COMMAND_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-command-menu-item.constant';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

const FORMER_EXPRESSION =
  'numberOfSelectedRecords == 1 and noneDefined(selectedRecords, "deletedAt") and noneEquals(selectedRecords, "conversationType", "DIRECT_MESSAGE")';

// TODO(@charlesBochet): remove with the agent-chat:switch-to-rules command once every workspace reaches chats through access rules
@Injectable()
export class AgentChatShareCommandVisibilityService {
  private readonly logger = new Logger(
    AgentChatShareCommandVisibilityService.name,
  );

  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
  ) {}

  async hideOnRuleAccessOrThrow({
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
      shareCommandMenuItem?.conditionalAvailabilityExpression !==
      FORMER_EXPRESSION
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
