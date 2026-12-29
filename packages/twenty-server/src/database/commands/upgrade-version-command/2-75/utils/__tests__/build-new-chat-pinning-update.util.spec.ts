import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

import { buildNewChatPinningUpdate } from 'src/database/commands/upgrade-version-command/2-75/utils/build-new-chat-pinning-update.util';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { fromCommandMenuItemExpressionsToConditionalRules } from 'src/engine/metadata-modules/flat-command-menu-item/utils/from-command-menu-item-expressions-to-conditional-rules.util';
import { fromFlatCommandMenuItemToCommandMenuItemDto } from 'src/engine/metadata-modules/flat-command-menu-item/utils/from-flat-command-menu-item-to-command-menu-item-dto.util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { createStandardCommandMenuItemFlatMetadata } from 'src/engine/workspace-manager/twenty-standard-application/utils/command-menu-item/create-standard-command-menu-item-flat-metadata.util';

const NOW = '2026-12-18T10:00:00.000Z';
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
  'pageType == "RECORD_PAGE" and objectMetadataItem.nameSingular == "inboxThread" and not isInSidePanel';
const PREVIOUS_NEW_CHAT = {
  ...STANDARD_NEW_CHAT,
  conditionalPinnedExpression: PREVIOUS_PINNED_EXPRESSION,
  ...fromCommandMenuItemExpressionsToConditionalRules({
    conditionalAvailabilityExpression:
      STANDARD_NEW_CHAT.conditionalAvailabilityExpression,
    conditionalPinnedExpression: PREVIOUS_PINNED_EXPRESSION,
  }),
  updatedAt: '2026-12-01T00:00:00.000Z',
};

const buildUpdate = (newChat: FlatCommandMenuItem) =>
  buildNewChatPinningUpdate({
    flatCommandMenuItemMaps: {
      byUniversalIdentifier: { [newChat.universalIdentifier]: newChat },
    },
    now: NOW,
  });

describe('buildNewChatPinningUpdate', () => {
  it('brings the former pin rule in line with a fresh workspace only once', () => {
    const updated = buildUpdate(PREVIOUS_NEW_CHAT);

    assertIsDefinedOrThrow(updated);
    expect(updated).toEqual(STANDARD_NEW_CHAT);
    expect(updated.conditionalPinned).not.toBeNull();
    expect(buildUpdate(updated)).toBeUndefined();
  });

  it('restores the legacy base pin while respecting an explicit unpin', () => {
    const overrides = { 'custom-application': { isPinned: false } };
    const updated = buildUpdate({
      ...PREVIOUS_NEW_CHAT,
      isPinned: false,
      conditionalPinned: null,
      overrides,
      universalOverrides: overrides,
    });

    assertIsDefinedOrThrow(updated);
    expect(updated.isPinned).toBe(true);
    expect(fromFlatCommandMenuItemToCommandMenuItemDto(updated).isPinned).toBe(
      false,
    );
  });

  it('leaves custom expressions, rules and other applications alone', () => {
    for (const change of [
      { conditionalPinnedExpression: 'false' },
      { conditionalPinned: STANDARD_NEW_CHAT.conditionalAvailability },
      { applicationUniversalIdentifier: 'other-application' },
    ]) {
      expect(buildUpdate({ ...PREVIOUS_NEW_CHAT, ...change })).toBeUndefined();
    }
  });
});
