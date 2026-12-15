import { parseConditionalEvaluationExpression } from 'twenty-shared/conditional-evaluation';
import { type CommandMenuContextApi } from 'twenty-shared/types';

import { EMPTY_COMMAND_MENU_CONTEXT_API } from '@/command-menu-item/constants/EmptyCommandMenuContextApi';
import { resolveCommandMenuItemPinning } from '@/command-menu-item/utils/resolveCommandMenuItemPinning';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

const COMMAND_MENU_ITEM = {
  isPinned: true,
  conditionalPinnedExpression: 'everyEquals(selectedRecords, "status", "SENT")',
  conditionalPinned: null,
};

const buildContextApi = (status: string): CommandMenuContextApi => ({
  ...EMPTY_COMMAND_MENU_CONTEXT_API,
  selectedRecords: [{ id: 'campaign-id', status }],
});

describe('resolveCommandMenuItemPinning', () => {
  it('keeps the pin while the expression holds', () => {
    expect(
      resolveCommandMenuItemPinning(COMMAND_MENU_ITEM, buildContextApi('SENT'))
        .isPinned,
    ).toBe(true);
  });

  it('unpins without hiding when the expression fails', () => {
    expect(
      resolveCommandMenuItemPinning(COMMAND_MENU_ITEM, buildContextApi('DRAFT'))
        .isPinned,
    ).toBe(false);
  });

  it('leaves an item without an expression alone', () => {
    const item = { ...COMMAND_MENU_ITEM, conditionalPinnedExpression: null };

    expect(
      resolveCommandMenuItemPinning(item, buildContextApi('DRAFT')).isPinned,
    ).toBe(true);
  });

  it('never pins an item that is not pinned to begin with', () => {
    const item = { ...COMMAND_MENU_ITEM, isPinned: false };

    expect(
      resolveCommandMenuItemPinning(item, buildContextApi('SENT')).isPinned,
    ).toBe(false);
  });

  it('pins on the targeted view only', () => {
    const item = {
      isPinned: true,
      conditionalPinnedExpression:
        "currentView.universalIdentifier == 'agencies-view'",
      conditionalPinned: null,
    };
    const buildViewContextApi = (
      universalIdentifier: string,
    ): CommandMenuContextApi => ({
      ...EMPTY_COMMAND_MENU_CONTEXT_API,
      currentView: { id: 'view-id', universalIdentifier, presetFilter: null },
    });

    expect(
      resolveCommandMenuItemPinning(item, buildViewContextApi('agencies-view'))
        .isPinned,
    ).toBe(true);
    expect(
      resolveCommandMenuItemPinning(item, buildViewContextApi('all-companies'))
        .isPinned,
    ).toBe(false);
  });

  describe('when the workspace reads rule trees', () => {
    const parseResult = parseConditionalEvaluationExpression({
      expression: 'everyEquals(selectedRecords, "status", "SENT")',
      metadataName: 'commandMenuItem',
    });
    const conditionalPinned = parseResult.isValid ? parseResult.node : null;

    const buildTreeContextApi = (status: string): CommandMenuContextApi => ({
      ...buildContextApi(status),
      featureFlags: {
        [FeatureFlagKey.IS_COMMAND_MENU_ITEM_CONDITIONAL_AVAILABILITY_ENABLED]: true,
      },
    });

    it('pins from the tree', () => {
      const item = {
        isPinned: true,
        conditionalPinnedExpression: null,
        conditionalPinned,
      };

      expect(
        resolveCommandMenuItemPinning(item, buildTreeContextApi('SENT'))
          .isPinned,
      ).toBe(true);
      expect(
        resolveCommandMenuItemPinning(item, buildTreeContextApi('DRAFT'))
          .isPinned,
      ).toBe(false);
    });

    it('ignores the legacy expression beside a tree', () => {
      const item = {
        isPinned: true,
        conditionalPinnedExpression:
          'everyEquals(selectedRecords, "status", "DRAFT")',
        conditionalPinned,
      };

      expect(
        resolveCommandMenuItemPinning(item, buildTreeContextApi('SENT'))
          .isPinned,
      ).toBe(true);
    });
  });
});
