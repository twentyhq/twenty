import isEqual from 'lodash.isequal';
import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { type FlatCommandMenuItemMaps } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item-maps.type';
import { fromCommandMenuItemExpressionsToConditionalRules } from 'src/engine/metadata-modules/flat-command-menu-item/utils/from-command-menu-item-expressions-to-conditional-rules.util';

const NEW_CHAT_UNIVERSAL_IDENTIFIER = '604bc9b2-e438-4572-bd35-726fa0fb2ec7';
const PREVIOUS_PINNED_EXPRESSION =
  'pageType == "RECORD_PAGE" and objectMetadataItem.nameSingular == "inboxThread" and not isInSidePanel';
const PINNED_EXPRESSION =
  'objectMetadataItem.nameSingular == "inboxThread" and not isInSidePanel and (pageType == "RECORD_PAGE" or (pageType == "INDEX_PAGE" and numberOfSelectedRecords == 0 and not isSelectAll))';

const getPinningRule = (conditionalPinnedExpression: string) =>
  fromCommandMenuItemExpressionsToConditionalRules({
    conditionalAvailabilityExpression: null,
    conditionalPinnedExpression,
  }).conditionalPinned;

const PREVIOUS_PINNING_RULE = getPinningRule(PREVIOUS_PINNED_EXPRESSION);
const PINNING_RULE = getPinningRule(PINNED_EXPRESSION);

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
      NEW_CHAT_UNIVERSAL_IDENTIFIER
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
    isPinned: true,
    conditionalPinnedExpression: PINNED_EXPRESSION,
    conditionalPinned: PINNING_RULE,
    updatedAt: now,
  };
};
