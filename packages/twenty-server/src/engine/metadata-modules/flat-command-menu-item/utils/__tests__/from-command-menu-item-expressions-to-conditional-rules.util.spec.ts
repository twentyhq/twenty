import { fromCommandMenuItemExpressionsToConditionalRules } from 'src/engine/metadata-modules/flat-command-menu-item/utils/from-command-menu-item-expressions-to-conditional-rules.util';

describe('fromCommandMenuItemExpressionsToConditionalRules', () => {
  it('builds a tree for each readable expression', () => {
    expect(
      fromCommandMenuItemExpressionsToConditionalRules({
        conditionalAvailabilityExpression: 'numberOfSelectedRecords > 0',
        conditionalPinnedExpression: 'isInSidePanel',
      }),
    ).toEqual({
      conditionalAvailability: expect.objectContaining({ type: 'COMPARISON' }),
      conditionalPinned: { type: 'VARIABLE', path: 'isInSidePanel' },
    });
  });

  it('leaves an unreadable expression without a tree instead of throwing', () => {
    expect(
      fromCommandMenuItemExpressionsToConditionalRules({
        conditionalAvailabilityExpression: 'numberOfSelectedRecords - 1 == 0',
        conditionalPinnedExpression: 'unknownVariable',
      }),
    ).toEqual({ conditionalAvailability: null, conditionalPinned: null });
  });

  it('has no tree without an expression', () => {
    expect(
      fromCommandMenuItemExpressionsToConditionalRules({
        conditionalAvailabilityExpression: null,
        conditionalPinnedExpression: undefined,
      }),
    ).toEqual({ conditionalAvailability: null, conditionalPinned: null });
  });
});
