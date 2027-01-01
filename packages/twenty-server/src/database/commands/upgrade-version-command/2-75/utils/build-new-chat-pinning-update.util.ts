import isEqual from 'lodash.isequal';
import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { type FlatCommandMenuItemMaps } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item-maps.type';
import { fromCommandMenuItemExpressionsToConditionalRules } from 'src/engine/metadata-modules/flat-command-menu-item/utils/from-command-menu-item-expressions-to-conditional-rules.util';
import { STANDARD_COMMAND_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-command-menu-item.constant';

const STANDARD_NEW_CHAT = STANDARD_COMMAND_MENU_ITEMS.newAiChat;
const PREVIOUS_PINNED_EXPRESSION =
  'pageType == "RECORD_PAGE" and objectMetadataItem.nameSingular == "inboxThread" and not isInSidePanel';

const getPinningRule = (conditionalPinnedExpression: string) =>
  fromCommandMenuItemExpressionsToConditionalRules({
    conditionalAvailabilityExpression: null,
    conditionalPinnedExpression,
  }).conditionalPinned;

const PREVIOUS_PINNING_RULE = getPinningRule(PREVIOUS_PINNED_EXPRESSION);
const PINNING_RULE = getPinningRule(
  STANDARD_NEW_CHAT.conditionalPinnedExpression,
);

export const buildNewChatPinningUpdate = ({
  flatCommandMenuItemMaps,
  now,
}: {
  flatCommandMenuItemMaps: Pick<
    FlatCommandMenuItemMaps,
    'byUniversalIdentifier'
  >;
  now: string;
}): FlatCommandMenuItem | undefined => {
  const newChat =
    flatCommandMenuItemMaps.byUniversalIdentifier[
      STANDARD_NEW_CHAT.universalIdentifier
    ];

  if (
    !isDefined(newChat) ||
    newChat.applicationUniversalIdentifier !==
      TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER ||
    newChat.conditionalPinnedExpression !== PREVIOUS_PINNED_EXPRESSION ||
    (isDefined(newChat.conditionalPinned) &&
      !isEqual(newChat.conditionalPinned, PREVIOUS_PINNING_RULE))
  ) {
    return;
  }

  return {
    ...newChat,
    isPinned: STANDARD_NEW_CHAT.isPinned,
    conditionalPinnedExpression: STANDARD_NEW_CHAT.conditionalPinnedExpression,
    conditionalPinned: PINNING_RULE,
    updatedAt: now,
  };
};
