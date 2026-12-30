import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { CommandMenuItemAvailabilityType } from 'twenty-shared/types';

import { buildFunctionsCommandFlagRemovalUpdates } from 'src/database/commands/upgrade-version-command/2-78/utils/build-functions-command-flag-removal-updates.util';
import { EngineComponentKey } from 'src/engine/metadata-modules/command-menu-item/enums/engine-component-key.enum';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { fromCommandMenuItemExpressionsToConditionalRules } from 'src/engine/metadata-modules/flat-command-menu-item/utils/from-command-menu-item-expressions-to-conditional-rules.util';
import { STANDARD_COMMAND_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-command-menu-item.constant';

const NOW = '2026-12-30T12:00:00.000Z';
const FLAGGED_EXPRESSION =
  'featureFlags.IS_FUNCTIONS_PAGE_ENABLED and (permissionFlags.WORKFLOWS or permissionFlags.LOGIC_FUNCTION_READ)';

const { universalIdentifier, conditionalAvailabilityExpression } =
  STANDARD_COMMAND_MENU_ITEMS.goToFunctions;

const getRule = (expression: string) =>
  fromCommandMenuItemExpressionsToConditionalRules({
    conditionalAvailabilityExpression: expression,
    conditionalPinnedExpression: null,
  }).conditionalAvailability;

const buildFunctionsCommand = ({
  conditionalAvailabilityExpression,
  conditionalAvailability,
}: Pick<
  FlatCommandMenuItem,
  'conditionalAvailabilityExpression' | 'conditionalAvailability'
>): FlatCommandMenuItem => ({
  workspaceId: '20202020-1111-4111-8111-111111111111',
  applicationId: '20202020-2222-4222-8222-222222222222',
  applicationUniversalIdentifier:
    TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
  createdAt: NOW,
  updatedAt: NOW,
  id: universalIdentifier,
  universalIdentifier,
  label: 'Functions',
  shortLabel: 'Functions',
  icon: 'IconBrandTypescript',
  position: 46.75,
  isPinned: false,
  isActive: true,
  isSystemSideEffect: false,
  engineComponentKey: EngineComponentKey.NAVIGATION,
  availabilityType: CommandMenuItemAvailabilityType.GLOBAL,
  conditionalAvailabilityExpression,
  conditionalPinnedExpression: null,
  conditionalAvailability,
  conditionalPinned: null,
  availabilityNativePageKey: null,
  availabilityObjectMetadataId: null,
  availabilityObjectMetadataUniversalIdentifier: null,
  navigationTargetObjectMetadataId: null,
  navigationTargetObjectMetadataUniversalIdentifier: null,
  frontComponentId: null,
  frontComponentUniversalIdentifier: null,
  pageLayoutId: null,
  pageLayoutUniversalIdentifier: null,
  workflowVersionId: null,
  coreWorkflowVersionId: null,
  hotKeys: null,
  payload: null,
  overrides: null,
  universalOverrides: null,
});

const buildUpdates = (commandMenuItem?: FlatCommandMenuItem) =>
  buildFunctionsCommandFlagRemovalUpdates({
    flatCommandMenuItemMaps: {
      byUniversalIdentifier: { [universalIdentifier]: commandMenuItem },
    },
    now: NOW,
  });

describe('buildFunctionsCommandFlagRemovalUpdates', () => {
  it('should bring the stored command to the expression new workspaces get', () => {
    const [update] = buildUpdates(
      buildFunctionsCommand({
        conditionalAvailabilityExpression: FLAGGED_EXPRESSION,
        conditionalAvailability: getRule(FLAGGED_EXPRESSION),
      }),
    );

    expect(update.conditionalAvailabilityExpression).toBe(
      conditionalAvailabilityExpression,
    );
    expect(update.conditionalAvailability).toEqual(
      getRule(conditionalAvailabilityExpression),
    );
    expect(buildUpdates(update)).toEqual([]);
  });

  it('should leave a missing or customized command alone', () => {
    expect(buildUpdates()).toEqual([]);
    expect(
      buildUpdates(
        buildFunctionsCommand({
          conditionalAvailabilityExpression: 'isSelectAll',
          conditionalAvailability: getRule('isSelectAll'),
        }),
      ),
    ).toEqual([]);
    expect(
      buildUpdates(
        buildFunctionsCommand({
          conditionalAvailabilityExpression: FLAGGED_EXPRESSION,
          conditionalAvailability: getRule('isSelectAll'),
        }),
      ),
    ).toEqual([]);
  });
});
