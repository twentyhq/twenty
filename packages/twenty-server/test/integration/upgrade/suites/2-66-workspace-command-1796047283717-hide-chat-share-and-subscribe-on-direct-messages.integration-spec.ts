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

const FORMER_EXPRESSION_BY_UNIVERSAL_IDENTIFIER: Record<string, string> = {
  [STANDARD_COMMAND_MENU_ITEMS.shareRecord.universalIdentifier]:
    'numberOfSelectedRecords == 1 and noneDefined(selectedRecords, "deletedAt")',
  [STANDARD_COMMAND_MENU_ITEMS.subscribeToAiChat.universalIdentifier]:
    'numberOfSelectedRecords >= 1 and permissionFlags.AI and featureFlags.IS_AI_CHAT_INBOX_ENABLED and noneDefined(selectedRecords, "deletedAt") and everyEquals(selectedRecords, "inboxStatus.isSubscribed", false)',
  [STANDARD_COMMAND_MENU_ITEMS.unsubscribeFromAiChat.universalIdentifier]:
    'numberOfSelectedRecords >= 1 and permissionFlags.AI and featureFlags.IS_AI_CHAT_INBOX_ENABLED and noneDefined(selectedRecords, "deletedAt") and everyEquals(selectedRecords, "inboxStatus.isSubscribed", true) and noneEquals(selectedRecords, "inboxStatus.isAssignedToMe", true)',
};

const CHAT_COMMAND_MENU_ITEMS = [
  STANDARD_COMMAND_MENU_ITEMS.shareRecord,
  STANDARD_COMMAND_MENU_ITEMS.subscribeToAiChat,
  STANDARD_COMMAND_MENU_ITEMS.unsubscribeFromAiChat,
].map(({ universalIdentifier, conditionalAvailabilityExpression }) => {
  assertIsDefinedOrThrow(conditionalAvailabilityExpression);

  const formerExpression =
    FORMER_EXPRESSION_BY_UNIVERSAL_IDENTIFIER[universalIdentifier];

  return {
    universalIdentifier,
    seededExpression: conditionalAvailabilityExpression,
    formerExpression,
    currentExpression: `${formerExpression}${EXCLUDE_DIRECT_MESSAGES_CLAUSE}`,
  };
});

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
      seededExpression,
    } of CHAT_COMMAND_MENU_ITEMS) {
      await setExpression(universalIdentifier, seededExpression);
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
      currentExpression,
    } of CHAT_COMMAND_MENU_ITEMS) {
      expect(await readExpression(universalIdentifier)).toBe(currentExpression);
    }
  });

  it('keeps an item whose expression the workspace changed', async () => {
    const [{ universalIdentifier }] = CHAT_COMMAND_MENU_ITEMS;

    await setExpression(universalIdentifier, 'false');

    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGUMENTS);

    expect(await readExpression(universalIdentifier)).toBe('false');
  });
});
