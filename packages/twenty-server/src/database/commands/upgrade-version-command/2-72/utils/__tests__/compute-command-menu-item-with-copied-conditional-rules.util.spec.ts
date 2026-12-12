import { computeCommandMenuItemWithCopiedConditionalRules } from 'src/database/commands/upgrade-version-command/2-72/utils/compute-command-menu-item-with-copied-conditional-rules.util';

const NOW = '2026-12-04T00:00:00.000Z';

const buildCommandMenuItem = (
  overrides: Partial<
    Parameters<
      typeof computeCommandMenuItemWithCopiedConditionalRules
    >[0]['flatCommandMenuItem']
  > = {},
) => ({
  conditionalAvailability: null,
  conditionalAvailabilityExpression: null,
  conditionalPinned: null,
  conditionalPinnedExpression: null,
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

describe('computeCommandMenuItemWithCopiedConditionalRules', () => {
  it('copies both expressions into trees', () => {
    const { commandMenuItemToUpdate, unreadableRuleMessages } =
      computeCommandMenuItemWithCopiedConditionalRules({
        flatCommandMenuItem: buildCommandMenuItem({
          conditionalAvailabilityExpression: 'numberOfSelectedRecords > 0',
          conditionalPinnedExpression: 'isInSidePanel',
        }),
        now: NOW,
      });

    expect(unreadableRuleMessages).toEqual([]);
    expect(commandMenuItemToUpdate?.conditionalAvailability).toMatchObject({
      type: 'COMPARISON',
    });
    expect(commandMenuItemToUpdate?.conditionalPinned).toMatchObject({
      type: 'VARIABLE',
      path: 'isInSidePanel',
    });
    expect(commandMenuItemToUpdate?.updatedAt).toBe(NOW);
  });

  it('leaves an item without expressions untouched', () => {
    expect(
      computeCommandMenuItemWithCopiedConditionalRules({
        flatCommandMenuItem: buildCommandMenuItem(),
        now: NOW,
      }),
    ).toEqual({ commandMenuItemToUpdate: undefined, unreadableRuleMessages: [] });
  });

  it('keeps a tree that matches its expression', () => {
    expect(
      computeCommandMenuItemWithCopiedConditionalRules({
        flatCommandMenuItem: buildCommandMenuItem({
          conditionalPinned: { type: 'VARIABLE', path: 'isInSidePanel' },
          conditionalPinnedExpression: 'isInSidePanel',
        }),
        now: NOW,
      }).commandMenuItemToUpdate,
    ).toBeUndefined();
  });

  it('rebuilds a tree that no longer matches its expression', () => {
    const { commandMenuItemToUpdate } =
      computeCommandMenuItemWithCopiedConditionalRules({
        flatCommandMenuItem: buildCommandMenuItem({
          conditionalPinned: { type: 'VARIABLE', path: 'isInSidePanel' },
          conditionalPinnedExpression: 'isSelectAll',
        }),
        now: NOW,
      });

    expect(commandMenuItemToUpdate?.conditionalPinned).toEqual({
      type: 'VARIABLE',
      path: 'isSelectAll',
    });
  });

  it('clears a tree whose expression was removed', () => {
    const { commandMenuItemToUpdate } =
      computeCommandMenuItemWithCopiedConditionalRules({
        flatCommandMenuItem: buildCommandMenuItem({
          conditionalPinned: { type: 'VARIABLE', path: 'isInSidePanel' },
        }),
        now: NOW,
      });

    expect(commandMenuItemToUpdate?.conditionalPinned).toBeNull();
  });

  it('reports an unreadable expression and still copies the readable one', () => {
    const { commandMenuItemToUpdate, unreadableRuleMessages } =
      computeCommandMenuItemWithCopiedConditionalRules({
        flatCommandMenuItem: buildCommandMenuItem({
          conditionalAvailabilityExpression: 'unknownVariable',
          conditionalPinnedExpression: 'isInSidePanel',
        }),
        now: NOW,
      });

    expect(unreadableRuleMessages).toHaveLength(1);
    expect(unreadableRuleMessages[0]).toContain(
      'conditionalAvailabilityExpression',
    );
    expect(commandMenuItemToUpdate?.conditionalAvailability).toBeNull();
    expect(commandMenuItemToUpdate?.conditionalPinned).toMatchObject({
      type: 'VARIABLE',
    });
  });
});
