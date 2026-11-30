import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';

import { type HideChatStatusCommandsOnDirectMessagesCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-workspace-command-1796058181555-hide-chat-status-commands-on-direct-messages.command';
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
  STANDARD_COMMAND_MENU_ITEMS.markAiChatAsDone,
  STANDARD_COMMAND_MENU_ITEMS.reopenAiChat,
  STANDARD_COMMAND_MENU_ITEMS.unsnoozeAiChat,
  STANDARD_COMMAND_MENU_ITEMS.snoozeAiChat,
].map(({ universalIdentifier, conditionalAvailabilityExpression }) => {
  assertIsDefinedOrThrow(conditionalAvailabilityExpression);

  return {
    universalIdentifier,
    currentExpression: conditionalAvailabilityExpression,
    formerExpression: conditionalAvailabilityExpression.replace(
      EXCLUDE_DIRECT_MESSAGES_CLAUSE,
      '',
    ),
  };
});

describe('2-66 workspace command - hide chat status commands on direct messages (integration)', () => {
  let command: HideChatStatusCommandsOnDirectMessagesCommand;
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
      getAppProviderByClassName<HideChatStatusCommandsOnDirectMessagesCommand>(
        'HideChatStatusCommandsOnDirectMessagesCommand',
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

  it('excludes direct messages from the standard chat Mark as done, Reopen, Snooze and Unsnooze items', async () => {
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
