import {
  type ConditionalEvaluationNode,
  parseConditionalEvaluationExpression,
} from 'twenty-shared/conditional-evaluation';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type AgentChatShareCommandVisibilityService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-share-command-visibility.service';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { STANDARD_COMMAND_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-command-menu-item.constant';

const FORMER_EXPRESSION =
  'numberOfSelectedRecords == 1 and noneDefined(selectedRecords, "deletedAt") and noneEquals(selectedRecords, "conversationType", "DIRECT_MESSAGE")';

const { universalIdentifier: SHARE_UNIVERSAL_IDENTIFIER } =
  STANDARD_COMMAND_MENU_ITEMS.shareRecord;

type ShareRules = {
  conditionalAvailability: ConditionalEvaluationNode | null;
  conditionalAvailabilityExpression: string | null;
};

const parse = (expression: string | null) => {
  const parseResult = parseConditionalEvaluationExpression({
    expression,
    metadataName: 'commandMenuItem',
  });

  return parseResult.isValid ? (parseResult.node ?? null) : null;
};

const readShareRules = async (): Promise<ShareRules> => {
  const [rules] = await global.testDataSource.query(
    `SELECT "conditionalAvailability", "conditionalAvailabilityExpression"
     FROM core."commandMenuItem"
     WHERE "workspaceId" = $1 AND "universalIdentifier" = $2`,
    [SEED_APPLE_WORKSPACE_ID, SHARE_UNIVERSAL_IDENTIFIER],
  );

  return rules;
};

describe('Agent chat Share command visibility switch (integration)', () => {
  let service: AgentChatShareCommandVisibilityService;
  let workspaceCacheService: WorkspaceCacheService;
  let seededRules: ShareRules;

  const writeShareRules = async (rules: ShareRules) => {
    await global.testDataSource.query(
      `UPDATE core."commandMenuItem"
       SET "conditionalAvailability" = $3::jsonb,
           "conditionalAvailabilityExpression" = $4
       WHERE "workspaceId" = $1 AND "universalIdentifier" = $2`,
      [
        SEED_APPLE_WORKSPACE_ID,
        SHARE_UNIVERSAL_IDENTIFIER,
        rules.conditionalAvailability,
        rules.conditionalAvailabilityExpression,
      ],
    );

    await workspaceCacheService.invalidateAndRecompute(
      SEED_APPLE_WORKSPACE_ID,
      ['flatCommandMenuItemMaps'],
    );
  };

  beforeAll(async () => {
    service = getAppProviderByClassName<AgentChatShareCommandVisibilityService>(
      'AgentChatShareCommandVisibilityService',
    );
    workspaceCacheService = getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    );

    seededRules = await readShareRules();
  });

  afterAll(async () => {
    await writeShareRules(seededRules);
  });

  it('rewrites the tree along with the expression', async () => {
    await writeShareRules({
      conditionalAvailability: parse(FORMER_EXPRESSION),
      conditionalAvailabilityExpression: FORMER_EXPRESSION,
    });

    await service.hideOnRuleAccessOrThrow({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      isDryRun: false,
    });

    const { conditionalAvailabilityExpression } =
      STANDARD_COMMAND_MENU_ITEMS.shareRecord;

    expect(await readShareRules()).toEqual({
      conditionalAvailability: parse(conditionalAvailabilityExpression),
      conditionalAvailabilityExpression,
    });
  });
});
