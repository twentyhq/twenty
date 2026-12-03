import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';

import { type OfferChatUnsubscribeToAssigneeCommand } from 'src/database/commands/upgrade-version-command/2-68/2-68-workspace-command-1796379791278-offer-chat-unsubscribe-to-assignee.command';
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

const { universalIdentifier: UNSUBSCRIBE_UNIVERSAL_IDENTIFIER } =
  STANDARD_COMMAND_MENU_ITEMS.unsubscribeFromAiChat;

const FORMER_EXPRESSION =
  'numberOfSelectedRecords >= 1 and permissionFlags.AI and featureFlags.IS_AI_CHAT_INBOX_ENABLED and noneDefined(selectedRecords, "deletedAt") and everyEquals(selectedRecords, "inboxStatus.isSubscribed", true) and noneEquals(selectedRecords, "inboxStatus.isAssignedToMe", true) and noneEquals(selectedRecords, "conversationType", "DIRECT_MESSAGE")';

describe('2-68 workspace command - offer chat unsubscribe to assignee (integration)', () => {
  let command: OfferChatUnsubscribeToAssigneeCommand;
  let workspaceCacheService: WorkspaceCacheService;
  let seededExpression: string;

  const commandMenuItemRepository = () =>
    getCoreRepository<CommandMenuItemEntity>(CommandMenuItemEntity);

  const setExpression = async (conditionalAvailabilityExpression: string) => {
    await commandMenuItemRepository().update(
      {
        universalIdentifier: UNSUBSCRIBE_UNIVERSAL_IDENTIFIER,
        workspaceId: SEED_APPLE_WORKSPACE_ID,
      },
      { conditionalAvailabilityExpression },
    );
    await workspaceCacheService.invalidateAndRecompute(
      SEED_APPLE_WORKSPACE_ID,
      ['flatCommandMenuItemMaps'],
    );
  };

  const readExpression = async () =>
    (
      await commandMenuItemRepository().findOneOrFail({
        where: {
          universalIdentifier: UNSUBSCRIBE_UNIVERSAL_IDENTIFIER,
          workspaceId: SEED_APPLE_WORKSPACE_ID,
        },
      })
    ).conditionalAvailabilityExpression;

  beforeAll(() => {
    command = getAppProviderByClassName<OfferChatUnsubscribeToAssigneeCommand>(
      'OfferChatUnsubscribeToAssigneeCommand',
    );
    workspaceCacheService = getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    );

    const { conditionalAvailabilityExpression } =
      STANDARD_COMMAND_MENU_ITEMS.unsubscribeFromAiChat;

    assertIsDefinedOrThrow(conditionalAvailabilityExpression);
    seededExpression = conditionalAvailabilityExpression;
  });

  afterAll(async () => {
    await setExpression(seededExpression);
  });

  it('offers Unsubscribe on chats assigned to the member', async () => {
    await setExpression(FORMER_EXPRESSION);

    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGUMENTS);

    expect(await readExpression()).toBe(seededExpression);
  });

  it('keeps an expression the workspace changed', async () => {
    await setExpression('false');

    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGUMENTS);

    expect(await readExpression()).toBe('false');
  });
});
