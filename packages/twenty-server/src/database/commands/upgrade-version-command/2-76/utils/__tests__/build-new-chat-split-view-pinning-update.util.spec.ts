import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

import { buildNewChatSplitViewPinningUpdate } from 'src/database/commands/upgrade-version-command/2-76/utils/build-new-chat-split-view-pinning-update.util';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { fromCommandMenuItemExpressionsToConditionalRules } from 'src/engine/metadata-modules/flat-command-menu-item/utils/from-command-menu-item-expressions-to-conditional-rules.util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { createStandardCommandMenuItemFlatMetadata } from 'src/engine/workspace-manager/twenty-standard-application/utils/command-menu-item/create-standard-command-menu-item-flat-metadata.util';

const NOW = '2026-12-28T13:42:13.219Z';
const STANDARD_NEW_CHAT = createStandardCommandMenuItemFlatMetadata({
  commandMenuItemName: 'newAiChat',
  commandMenuItemId: 'command-id',
  workspaceId: 'workspace-id',
  twentyStandardApplicationId: 'application-id',
  dependencyFlatEntityMaps: {
    flatObjectMetadataMaps: createEmptyFlatEntityMaps(),
  },
  now: NOW,
});
const PREVIOUS_PINNED_EXPRESSION =
  'objectMetadataItem.nameSingular == "inboxThread" and not isInSidePanel and (pageType == "RECORD_PAGE" or (pageType == "INDEX_PAGE" and numberOfSelectedRecords == 0 and not isSelectAll))';
const PREVIOUS_NEW_CHAT = {
  ...STANDARD_NEW_CHAT,
  conditionalPinnedExpression: PREVIOUS_PINNED_EXPRESSION,
  ...fromCommandMenuItemExpressionsToConditionalRules({
    conditionalAvailabilityExpression:
      STANDARD_NEW_CHAT.conditionalAvailabilityExpression,
    conditionalPinnedExpression: PREVIOUS_PINNED_EXPRESSION,
  }),
};

const buildUpdate = (newChat: FlatCommandMenuItem) =>
  buildNewChatSplitViewPinningUpdate({
    flatCommandMenuItemMaps: {
      byUniversalIdentifier: { [newChat.universalIdentifier]: newChat },
    },
    now: NOW,
  });

describe('buildNewChatSplitViewPinningUpdate', () => {
  it('updates both forms of the previous default only once', () => {
    const updated = buildUpdate(PREVIOUS_NEW_CHAT);

    assertIsDefinedOrThrow(updated);
    expect(updated).toEqual(STANDARD_NEW_CHAT);
    expect(updated.conditionalPinned).not.toBeNull();
    expect(buildUpdate(updated)).toBeUndefined();
  });

  it('preserves an unpinned command when only the expression was stored', () => {
    const updated = buildUpdate({
      ...PREVIOUS_NEW_CHAT,
      isPinned: false,
      conditionalPinned: null,
    });

    expect(updated).toEqual({ ...STANDARD_NEW_CHAT, isPinned: false });
  });

  it('leaves custom expressions and rules untouched', () => {
    for (const change of [
      { conditionalPinnedExpression: 'false' },
      { conditionalPinned: STANDARD_NEW_CHAT.conditionalAvailability },
    ]) {
      expect(buildUpdate({ ...PREVIOUS_NEW_CHAT, ...change })).toBeUndefined();
    }
  });
});
