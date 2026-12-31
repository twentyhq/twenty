import isEqual from 'lodash.isequal';
import { isDefined } from 'twenty-shared/utils';

import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { fromCommandMenuItemExpressionsToConditionalRules } from 'src/engine/metadata-modules/flat-command-menu-item/utils/from-command-menu-item-expressions-to-conditional-rules.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { STANDARD_COMMAND_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-command-menu-item.constant';

const LAYOUTS_EXPRESSION =
  'pageType != "SETTINGS_PAGE" and not isLayoutCustomizationModeEnabled and permissionFlags.LAYOUTS';

const getAvailabilityRule = (conditionalAvailabilityExpression: string) =>
  fromCommandMenuItemExpressionsToConditionalRules({
    conditionalAvailabilityExpression,
    conditionalPinnedExpression: null,
  }).conditionalAvailability;

export const buildEditLayoutCommandPermissionUpdates = ({
  flatCommandMenuItemMaps,
  now,
}: {
  flatCommandMenuItemMaps: Pick<
    FlatEntityMaps<FlatCommandMenuItem>,
    'byUniversalIdentifier'
  >;
  now: string;
}): FlatCommandMenuItem[] => {
  const { universalIdentifier, conditionalAvailabilityExpression } =
    STANDARD_COMMAND_MENU_ITEMS.editRecordPageLayout;
  const commandMenuItem =
    flatCommandMenuItemMaps.byUniversalIdentifier[universalIdentifier];

  if (
    !isDefined(commandMenuItem) ||
    commandMenuItem.conditionalAvailabilityExpression !== LAYOUTS_EXPRESSION ||
    (isDefined(commandMenuItem.conditionalAvailability) &&
      !isEqual(
        commandMenuItem.conditionalAvailability,
        getAvailabilityRule(LAYOUTS_EXPRESSION),
      ))
  ) {
    return [];
  }

  return [
    {
      ...commandMenuItem,
      conditionalAvailabilityExpression,
      conditionalAvailability: getAvailabilityRule(
        conditionalAvailabilityExpression,
      ),
      updatedAt: now,
    },
  ];
};
