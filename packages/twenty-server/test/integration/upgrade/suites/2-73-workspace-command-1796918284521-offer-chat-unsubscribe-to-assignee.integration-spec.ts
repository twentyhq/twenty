import {
  type ConditionalEvaluationNode,
  parseConditionalEvaluationExpression,
} from 'twenty-shared/conditional-evaluation';
import { isDefined } from 'twenty-shared/utils';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';

import { type OfferChatUnsubscribeToAssigneeCommand } from 'src/database/commands/upgrade-version-command/2-73/2-73-workspace-command-1796918284521-offer-chat-unsubscribe-to-assignee.command';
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

const UNSUBSCRIBE_COMMAND_MENU_ITEM_CRITERIA = {
  universalIdentifier:
    STANDARD_COMMAND_MENU_ITEMS.unsubscribeFromAiChat.universalIdentifier,
  workspaceId: SEED_APPLE_WORKSPACE_ID,
};

const FORMER_EXPRESSION =
  'numberOfSelectedRecords >= 1 and permissionFlags.AI and featureFlags.IS_AI_CHAT_INBOX_ENABLED and noneDefined(selectedRecords, "deletedAt") and everyEquals(selectedRecords, "inboxStatus.isSubscribed", true) and noneEquals(selectedRecords, "inboxStatus.isAssignedToMe", true) and noneEquals(selectedRecords, "conversationType", "DIRECT_MESSAGE")';

type AvailabilityRule = {
  conditionalAvailabilityExpression: string | null;
  conditionalAvailability: ConditionalEvaluationNode | null;
};

const parseOrThrow = (expression: string): ConditionalEvaluationNode => {
  const parseResult = parseConditionalEvaluationExpression({
    expression,
    metadataName: 'commandMenuItem',
  });

  if (!parseResult.isValid || !isDefined(parseResult.node)) {
    throw new Error(`Cannot parse ${expression}`);
  }

  return parseResult.node;
};

const FORMER_RULE: AvailabilityRule = {
  conditionalAvailabilityExpression: FORMER_EXPRESSION,
  conditionalAvailability: parseOrThrow(FORMER_EXPRESSION),
};

describe('2-73 workspace command - offer chat unsubscribe to assignee (integration)', () => {
  let command: OfferChatUnsubscribeToAssigneeCommand;
  let workspaceCacheService: WorkspaceCacheService;
  let seededRule: AvailabilityRule;

  const commandMenuItemRepository = () =>
    getCoreRepository<CommandMenuItemEntity>(CommandMenuItemEntity);

  const setRule = async (rule: AvailabilityRule) => {
    await commandMenuItemRepository().update(
      UNSUBSCRIBE_COMMAND_MENU_ITEM_CRITERIA,
      rule,
    );
    await workspaceCacheService.invalidateAndRecompute(
      SEED_APPLE_WORKSPACE_ID,
      ['flatCommandMenuItemMaps'],
    );
  };

  const readRule = async (): Promise<AvailabilityRule> => {
    const { conditionalAvailabilityExpression, conditionalAvailability } =
      await commandMenuItemRepository().findOneOrFail({
        where: UNSUBSCRIBE_COMMAND_MENU_ITEM_CRITERIA,
      });

    return { conditionalAvailabilityExpression, conditionalAvailability };
  };

  beforeAll(async () => {
    command = getAppProviderByClassName<OfferChatUnsubscribeToAssigneeCommand>(
      'OfferChatUnsubscribeToAssigneeCommand',
    );
    workspaceCacheService = getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    );
    seededRule = await readRule();
  });

  afterAll(async () => {
    await setRule(seededRule);
  });

  it('offers Unsubscribe on chats assigned to the member', async () => {
    await setRule(FORMER_RULE);

    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGUMENTS);

    expect(await readRule()).toEqual(seededRule);
  });

  it('keeps a rule the workspace changed', async () => {
    const changedRule: AvailabilityRule = {
      conditionalAvailabilityExpression: 'false',
      conditionalAvailability: parseOrThrow('false'),
    };

    await setRule(changedRule);

    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGUMENTS);

    expect(await readRule()).toEqual(changedRule);
  });

  it('keeps a rule the workspace changed in its tree only', async () => {
    const changedRule: AvailabilityRule = {
      ...FORMER_RULE,
      conditionalAvailability: parseOrThrow('false'),
    };

    await setRule(changedRule);

    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGUMENTS);

    expect(await readRule()).toEqual(changedRule);
  });
});
