import {
  type ConditionalEvaluationNode,
  parseConditionalEvaluationExpression,
} from 'twenty-shared/conditional-evaluation';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type CopyCommandMenuItemRulesToTreesCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-workspace-command-1796904883949-copy-command-menu-item-rules-to-trees.command';
import { type FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { STANDARD_COMMAND_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-command-menu-item.constant';

const RUN_ON_WORKSPACE_ARGS = {
  workspaceId: SEED_APPLE_WORKSPACE_ID,
  options: {},
  index: 0,
  total: 1,
};

const AVAILABILITY_RULE_ITEM_UNIVERSAL_IDENTIFIER =
  STANDARD_COMMAND_MENU_ITEMS.deleteRecords.universalIdentifier;

const PINNED_RULE_ITEM_UNIVERSAL_IDENTIFIER =
  STANDARD_COMMAND_MENU_ITEMS.createNewRecord.universalIdentifier;

const UNREADABLE_RULE_ITEM_UNIVERSAL_IDENTIFIER =
  STANDARD_COMMAND_MENU_ITEMS.restoreRecords.universalIdentifier;

const PLANTED_ITEM_UNIVERSAL_IDENTIFIERS = [
  AVAILABILITY_RULE_ITEM_UNIVERSAL_IDENTIFIER,
  PINNED_RULE_ITEM_UNIVERSAL_IDENTIFIER,
  UNREADABLE_RULE_ITEM_UNIVERSAL_IDENTIFIER,
];

type CommandMenuItemRules = {
  conditionalAvailability: ConditionalEvaluationNode | null;
  conditionalAvailabilityExpression: string | null;
  conditionalPinned: ConditionalEvaluationNode | null;
  conditionalPinnedExpression: string | null;
};

type CommandMenuItemRulesRow = CommandMenuItemRules & {
  universalIdentifier: string;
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

const PLANTED_RULES: Record<string, CommandMenuItemRules> = {
  [AVAILABILITY_RULE_ITEM_UNIVERSAL_IDENTIFIER]: {
    conditionalAvailability: null,
    conditionalAvailabilityExpression: 'numberOfSelectedRecords > 0',
    conditionalPinned: null,
    conditionalPinnedExpression: null,
  },
  [PINNED_RULE_ITEM_UNIVERSAL_IDENTIFIER]: {
    conditionalAvailability: null,
    conditionalAvailabilityExpression: null,
    conditionalPinned: null,
    conditionalPinnedExpression: 'numberOfSelectedRecords == 0',
  },
  [UNREADABLE_RULE_ITEM_UNIVERSAL_IDENTIFIER]: {
    conditionalAvailability: null,
    conditionalAvailabilityExpression: 'unknownVariable == 1',
    conditionalPinned: null,
    conditionalPinnedExpression: null,
  },
};

const readPlantedRules = async (): Promise<
  Record<string, CommandMenuItemRules>
> => {
  const rows: CommandMenuItemRulesRow[] = await global.testDataSource.query(
    `SELECT "universalIdentifier", "conditionalAvailability",
            "conditionalAvailabilityExpression", "conditionalPinned",
            "conditionalPinnedExpression"
     FROM core."commandMenuItem"
     WHERE "workspaceId" = $1 AND "universalIdentifier" = ANY($2::uuid[])`,
    [SEED_APPLE_WORKSPACE_ID, PLANTED_ITEM_UNIVERSAL_IDENTIFIERS],
  );

  return Object.fromEntries(
    rows.map(({ universalIdentifier, ...rules }) => [
      universalIdentifier,
      rules,
    ]),
  );
};

describe('2-72 workspace command - copy command menu item rules to trees (integration)', () => {
  let command: CopyCommandMenuItemRulesToTreesCommand;
  let workspaceCacheService: WorkspaceCacheService;
  let featureFlagService: FeatureFlagService;
  let seededRules: Record<string, CommandMenuItemRules>;

  const writeRules = async (
    rulesByItem: Record<string, CommandMenuItemRules>,
  ) => {
    for (const [universalIdentifier, rules] of Object.entries(rulesByItem)) {
      await global.testDataSource.query(
        `UPDATE core."commandMenuItem"
         SET "conditionalAvailability" = $3::jsonb,
             "conditionalAvailabilityExpression" = $4,
             "conditionalPinned" = $5::jsonb,
             "conditionalPinnedExpression" = $6
         WHERE "workspaceId" = $1 AND "universalIdentifier" = $2`,
        [
          SEED_APPLE_WORKSPACE_ID,
          universalIdentifier,
          rules.conditionalAvailability,
          rules.conditionalAvailabilityExpression,
          rules.conditionalPinned,
          rules.conditionalPinnedExpression,
        ],
      );
    }

    await workspaceCacheService.invalidateAndRecompute(
      SEED_APPLE_WORKSPACE_ID,
      ['flatCommandMenuItemMaps'],
    );
  };

  const setWorkspaceReadsTreesOnly = async (value: boolean) => {
    await featureFlagService.upsertWorkspaceFeatureFlag({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      featureFlag:
        FeatureFlagKey.IS_COMMAND_MENU_ITEM_CONDITIONAL_AVAILABILITY_ENABLED,
      value,
    });
  };

  const doesWorkspaceReadTreesOnly = () =>
    featureFlagService.isFeatureEnabled(
      FeatureFlagKey.IS_COMMAND_MENU_ITEM_CONDITIONAL_AVAILABILITY_ENABLED,
      SEED_APPLE_WORKSPACE_ID,
    );

  beforeAll(async () => {
    command = getAppProviderByClassName<CopyCommandMenuItemRulesToTreesCommand>(
      'CopyCommandMenuItemRulesToTreesCommand',
    );
    workspaceCacheService = getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    );
    featureFlagService =
      getAppProviderByClassName<FeatureFlagService>('FeatureFlagService');

    seededRules = await readPlantedRules();
  });

  beforeEach(async () => {
    await setWorkspaceReadsTreesOnly(false);
  });

  afterAll(async () => {
    await writeRules(seededRules);
    await setWorkspaceReadsTreesOnly(true);
  });

  it('changes nothing on a dry run', async () => {
    await writeRules(PLANTED_RULES);

    await command.runOnWorkspace({
      ...RUN_ON_WORKSPACE_ARGS,
      options: { dryRun: true },
    });

    expect(await readPlantedRules()).toEqual(PLANTED_RULES);
    expect(await doesWorkspaceReadTreesOnly()).toBe(false);
  });

  it('copies each readable rule into a tree, keeps every expression and changes nothing on a second run', async () => {
    await writeRules(PLANTED_RULES);

    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGS);

    const rules = await readPlantedRules();

    expect(rules).toEqual({
      [AVAILABILITY_RULE_ITEM_UNIVERSAL_IDENTIFIER]: {
        ...PLANTED_RULES[AVAILABILITY_RULE_ITEM_UNIVERSAL_IDENTIFIER],
        conditionalAvailability: parseOrThrow('numberOfSelectedRecords > 0'),
      },
      [PINNED_RULE_ITEM_UNIVERSAL_IDENTIFIER]: {
        ...PLANTED_RULES[PINNED_RULE_ITEM_UNIVERSAL_IDENTIFIER],
        conditionalPinned: parseOrThrow('numberOfSelectedRecords == 0'),
      },
      [UNREADABLE_RULE_ITEM_UNIVERSAL_IDENTIFIER]:
        PLANTED_RULES[UNREADABLE_RULE_ITEM_UNIVERSAL_IDENTIFIER],
    });

    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGS);

    expect(await readPlantedRules()).toEqual(rules);
  });

  it('rebuilds a tree that no longer matches its expression', async () => {
    await writeRules({
      [AVAILABILITY_RULE_ITEM_UNIVERSAL_IDENTIFIER]: {
        ...PLANTED_RULES[AVAILABILITY_RULE_ITEM_UNIVERSAL_IDENTIFIER],
        conditionalAvailability: parseOrThrow('numberOfSelectedRecords > 0'),
        conditionalAvailabilityExpression: 'numberOfSelectedRecords > 1',
      },
    });

    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGS);

    expect(
      (await readPlantedRules())[AVAILABILITY_RULE_ITEM_UNIVERSAL_IDENTIFIER]
        .conditionalAvailability,
    ).toEqual(parseOrThrow('numberOfSelectedRecords > 1'));
  });

  it('keeps the workspace on its expressions while one of them cannot be read', async () => {
    await writeRules(PLANTED_RULES);

    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGS);

    expect(await doesWorkspaceReadTreesOnly()).toBe(false);
  });

  it('makes the workspace read the trees only once every rule is copied', async () => {
    await writeRules({
      ...PLANTED_RULES,
      [UNREADABLE_RULE_ITEM_UNIVERSAL_IDENTIFIER]:
        seededRules[UNREADABLE_RULE_ITEM_UNIVERSAL_IDENTIFIER],
    });

    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGS);

    expect(await doesWorkspaceReadTreesOnly()).toBe(true);
  });
});
