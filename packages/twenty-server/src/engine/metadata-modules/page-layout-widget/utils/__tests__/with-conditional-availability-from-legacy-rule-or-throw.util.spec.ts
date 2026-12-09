import { buildDeviceConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';

import { withConditionalAvailabilityFromLegacyRuleOrThrow } from 'src/engine/metadata-modules/page-layout-widget/utils/with-conditional-availability-from-legacy-rule-or-throw.util';

describe('withConditionalAvailabilityFromLegacyRuleOrThrow', () => {
  it('adds the tree of a rule sent as text', () => {
    expect(
      withConditionalAvailabilityFromLegacyRuleOrThrow({
        id: 'widget',
        conditionalAvailabilityExpression: 'device == "MOBILE"',
      }),
    ).toEqual({
      id: 'widget',
      conditionalAvailabilityExpression: 'device == "MOBILE"',
      conditionalAvailability: buildDeviceConditionalEvaluationNode('MOBILE'),
    });
  });

  it('adds the tree of a rule sent as json-logic', () => {
    const conditionalDisplay = {
      and: [{ '===': [{ var: 'device' }, 'DESKTOP'] }],
    };

    expect(
      withConditionalAvailabilityFromLegacyRuleOrThrow({ conditionalDisplay }),
    ).toEqual({
      conditionalDisplay,
      conditionalAvailability: buildDeviceConditionalEvaluationNode('DESKTOP'),
    });
  });

  it('keeps the tree sent with a legacy rule', () => {
    const input = {
      conditionalAvailabilityExpression: 'device == "MOBILE"',
      conditionalAvailability: null,
    };

    expect(withConditionalAvailabilityFromLegacyRuleOrThrow(input)).toBe(input);
  });

  it('leaves an input without a rule as it is', () => {
    const input = {
      id: 'widget',
      conditionalAvailabilityExpression: undefined,
    };

    expect(withConditionalAvailabilityFromLegacyRuleOrThrow(input)).toBe(input);
  });

  it('clears the tree of a rule cleared through its legacy form', () => {
    expect(
      withConditionalAvailabilityFromLegacyRuleOrThrow({
        conditionalAvailabilityExpression: null,
        conditionalDisplay: null,
      }),
    ).toEqual({
      conditionalAvailabilityExpression: null,
      conditionalDisplay: null,
      conditionalAvailability: null,
    });
  });

  it('rejects a rule it cannot read', () => {
    expect(() =>
      withConditionalAvailabilityFromLegacyRuleOrThrow({
        conditionalAvailabilityExpression: 'numberOfSelectedRecords - 1 == 0',
      }),
    ).toThrow('The visibility rule of the widget cannot be read');
  });
});
