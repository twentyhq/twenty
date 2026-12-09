import {
  buildDeviceConditionalEvaluationNode,
  type ConditionalEvaluationNode,
} from 'twenty-shared/conditional-evaluation';
import { STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS } from 'twenty-shared/metadata';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type CopyRemainingPageLayoutWidgetRulesToConditionalAvailabilityCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-workspace-command-1796814982019-copy-remaining-page-layout-widget-rules-to-conditional-availability.command';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const WIDGET_UNIVERSAL_IDENTIFIER =
  STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS.companyRecordPage.tabs.home.widgets
    .people.universalIdentifier;

type WidgetRule = {
  conditionalAvailability: ConditionalEvaluationNode | null;
  conditionalAvailabilityExpression: string | null;
};

describe('2-72 workspace command - copy remaining page layout widget rules to conditional availability (integration)', () => {
  let command: CopyRemainingPageLayoutWidgetRulesToConditionalAvailabilityCommand;
  let workspaceCacheService: WorkspaceCacheService;
  let seededRule: WidgetRule;

  const readWidgetRule = async (): Promise<WidgetRule> => {
    const [widgetRule]: WidgetRule[] = await global.testDataSource.query(
      `SELECT "conditionalAvailability", "conditionalAvailabilityExpression"
       FROM core."pageLayoutWidget"
       WHERE "workspaceId" = $1 AND "universalIdentifier" = $2`,
      [SEED_APPLE_WORKSPACE_ID, WIDGET_UNIVERSAL_IDENTIFIER],
    );

    return widgetRule;
  };

  const writeWidgetRule = async (widgetRule: WidgetRule) => {
    await global.testDataSource.query(
      `UPDATE core."pageLayoutWidget"
       SET "conditionalAvailability" = $3::jsonb,
           "conditionalAvailabilityExpression" = $4
       WHERE "workspaceId" = $1 AND "universalIdentifier" = $2`,
      [
        SEED_APPLE_WORKSPACE_ID,
        WIDGET_UNIVERSAL_IDENTIFIER,
        widgetRule.conditionalAvailability,
        widgetRule.conditionalAvailabilityExpression,
      ],
    );

    await workspaceCacheService.invalidateAndRecompute(
      SEED_APPLE_WORKSPACE_ID,
      ['flatPageLayoutWidgetMaps'],
    );
  };

  beforeAll(async () => {
    command =
      getAppProviderByClassName<CopyRemainingPageLayoutWidgetRulesToConditionalAvailabilityCommand>(
        'CopyRemainingPageLayoutWidgetRulesToConditionalAvailabilityCommand',
      );
    workspaceCacheService = getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    );

    seededRule = await readWidgetRule();
  });

  afterAll(async () => {
    await writeWidgetRule(seededRule);
  });

  it('copies a rule written as text only into a tree', async () => {
    await writeWidgetRule({
      conditionalAvailability: null,
      conditionalAvailabilityExpression: 'device == "MOBILE"',
    });

    await command.runOnWorkspace({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      options: {},
      index: 0,
      total: 1,
    });

    expect(await readWidgetRule()).toEqual({
      conditionalAvailability: buildDeviceConditionalEvaluationNode('MOBILE'),
      conditionalAvailabilityExpression: 'device == "MOBILE"',
    });
  });
});
