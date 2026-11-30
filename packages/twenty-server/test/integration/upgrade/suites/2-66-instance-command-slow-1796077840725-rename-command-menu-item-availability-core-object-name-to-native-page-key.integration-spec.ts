import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { WORKFLOW_PRIVACY_COMMAND_MENU_ITEM_EXPRESSIONS } from 'src/database/commands/upgrade-version-command/2-62/constants/move-workflow-privacy-command-menu-items-to-is-private.constant';
import { type MoveWorkflowPrivacyCommandMenuItemsToIsPrivateCommand } from 'src/database/commands/upgrade-version-command/2-62/2-62-workspace-command-1795427773230-move-workflow-privacy-command-menu-items-to-is-private.command';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const [MAKE_WORKFLOW_PRIVATE] = WORKFLOW_PRIVACY_COMMAND_MENU_ITEM_EXPRESSIONS;

type CommandMenuItemScopeRow = {
  availabilityNativePageKey: string | null;
  conditionalAvailabilityExpression: string | null;
};

describe('2-66 slow instance command 1796077840725 - rename command menu item availability core object name to native page key (integration)', () => {
  const setCommandMenuItem = async ({
    availabilityNativePageKey,
    conditionalAvailabilityExpression,
  }: CommandMenuItemScopeRow) => {
    await globalThis.testDataSource.query(
      `UPDATE "core"."commandMenuItem"
        SET "availabilityNativePageKey" = $3,
          "conditionalAvailabilityExpression" = $4
        WHERE "workspaceId" = $1 AND "universalIdentifier" = $2`,
      [
        SEED_APPLE_WORKSPACE_ID,
        MAKE_WORKFLOW_PRIVATE.universalIdentifier,
        availabilityNativePageKey,
        conditionalAvailabilityExpression,
      ],
    );

    await getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, [
      'flatCommandMenuItemMaps',
    ]);
  };

  const findCommandMenuItem = async (): Promise<CommandMenuItemScopeRow> => {
    const [commandMenuItem] = await globalThis.testDataSource.query(
      `SELECT "availabilityNativePageKey", "conditionalAvailabilityExpression"
        FROM "core"."commandMenuItem"
        WHERE "workspaceId" = $1 AND "universalIdentifier" = $2`,
      [SEED_APPLE_WORKSPACE_ID, MAKE_WORKFLOW_PRIVATE.universalIdentifier],
    );

    return commandMenuItem;
  };

  afterAll(async () => {
    await setCommandMenuItem({
      availabilityNativePageKey: 'workflows',
      conditionalAvailabilityExpression: MAKE_WORKFLOW_PRIVATE.expression,
    });
  });

  it('lets an earlier workspace command update an item that still holds the scope from before the rename', async () => {
    await setCommandMenuItem({
      availabilityNativePageKey: 'workflow',
      conditionalAvailabilityExpression: MAKE_WORKFLOW_PRIVATE.legacyExpression,
    });

    await getAppProviderByClassName<MoveWorkflowPrivacyCommandMenuItemsToIsPrivateCommand>(
      'MoveWorkflowPrivacyCommandMenuItemsToIsPrivateCommand',
    ).runOnWorkspace({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      options: { dryRun: false },
      index: 0,
      total: 1,
    });

    expect(await findCommandMenuItem()).toEqual({
      availabilityNativePageKey: 'workflow',
      conditionalAvailabilityExpression: MAKE_WORKFLOW_PRIVATE.expression,
    });
  });
});
