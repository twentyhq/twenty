import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';

import { type HideChatShareAndSubscribeOnDirectMessagesCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-workspace-command-1796047283717-hide-chat-share-and-subscribe-on-direct-messages.command';
import { CommandMenuItemEntity } from 'src/engine/metadata-modules/command-menu-item/entities/command-menu-item.entity';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { STANDARD_COMMAND_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-command-menu-item.constant';

const RUN_ON_WORKSPACE_ARGUMENTS = {
  workspaceId: SEED_APPLE_WORKSPACE_ID,
  options: {},
  index: 0,
  total: 1,
};

const EXCLUDE_DIRECT_MESSAGES_CLAUSE =
  ' and noneEquals(selectedRecords, "conversationType", "DIRECT_MESSAGE")';

const CHAT_COMMAND_MENU_ITEMS = [
  {
    standardCommandMenuItem: STANDARD_COMMAND_MENU_ITEMS.shareRecord,
    formerExpression:
      'numberOfSelectedRecords == 1 and noneDefined(selectedRecords, "deletedAt")',
  },
  {
    standardCommandMenuItem: STANDARD_COMMAND_MENU_ITEMS.subscribeToAiChat,
    formerExpression:
      'numberOfSelectedRecords >= 1 and permissionFlags.AI and featureFlags.IS_AI_CHAT_INBOX_ENABLED and noneDefined(selectedRecords, "deletedAt") and everyEquals(selectedRecords, "inboxStatus.isSubscribed", false)',
  },
  {
    standardCommandMenuItem: STANDARD_COMMAND_MENU_ITEMS.unsubscribeFromAiChat,
    formerExpression:
      'numberOfSelectedRecords >= 1 and permissionFlags.AI and featureFlags.IS_AI_CHAT_INBOX_ENABLED and noneDefined(selectedRecords, "deletedAt") and everyEquals(selectedRecords, "inboxStatus.isSubscribed", true) and noneEquals(selectedRecords, "inboxStatus.isAssignedToMe", true)',
  },
].map(
  ({
    standardCommandMenuItem: {
      universalIdentifier,
      conditionalAvailabilityExpression,
    },
    formerExpression,
  }) => {
    assertIsDefinedOrThrow(conditionalAvailabilityExpression);

    return {
      universalIdentifier,
      currentExpression: conditionalAvailabilityExpression,
      expressionAfterCommand: `${formerExpression}${EXCLUDE_DIRECT_MESSAGES_CLAUSE}`,
      formerExpression,
    };
  },
);

describe('2-66 workspace command - hide chat share and subscribe on direct messages (integration)', () => {
  let command: HideChatShareAndSubscribeOnDirectMessagesCommand;
  let workspaceCacheService: WorkspaceCacheService;

  const commandMenuItemRepository = () =>
    getCoreRepository<CommandMenuItemEntity>(CommandMenuItemEntity);

  const setExpression = async (
    universalIdentifier: string,
    conditionalAvailabilityExpression: string,
  ) => {
    await commandMenuItemRepository().update(
      { universalIdentifier, workspaceId: SEED_APPLE_WORKSPACE_ID },
      { conditionalAvailabilityExpression },
    );
    await workspaceCacheService.invalidateAndRecompute(
      SEED_APPLE_WORKSPACE_ID,
      ['flatCommandMenuItemMaps'],
    );
  };

  const readExpression = async (universalIdentifier: string) =>
    (
      await commandMenuItemRepository().findOneOrFail({
        where: { universalIdentifier, workspaceId: SEED_APPLE_WORKSPACE_ID },
      })
    ).conditionalAvailabilityExpression;

  beforeAll(() => {
    command =
      getAppProviderByClassName<HideChatShareAndSubscribeOnDirectMessagesCommand>(
        'HideChatShareAndSubscribeOnDirectMessagesCommand',
      );
    workspaceCacheService = getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    );
  });

  afterAll(async () => {
    for (const {
      universalIdentifier,
      currentExpression,
    } of CHAT_COMMAND_MENU_ITEMS) {
      await setExpression(universalIdentifier, currentExpression);
    }
  });

  it('excludes direct messages from the standard chat Share, Subscribe and Unsubscribe items', async () => {
    for (const {
      universalIdentifier,
      formerExpression,
    } of CHAT_COMMAND_MENU_ITEMS) {
      await setExpression(universalIdentifier, formerExpression);
    }

    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGUMENTS);

    for (const {
      universalIdentifier,
      expressionAfterCommand,
    } of CHAT_COMMAND_MENU_ITEMS) {
      expect(await readExpression(universalIdentifier)).toBe(
        expressionAfterCommand,
      );
    }
  });

  it('keeps an item whose expression the workspace changed', async () => {
    const [{ universalIdentifier }] = CHAT_COMMAND_MENU_ITEMS;

    await setExpression(universalIdentifier, 'false');

    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGUMENTS);

    expect(await readExpression(universalIdentifier)).toBe('false');
  });
});
