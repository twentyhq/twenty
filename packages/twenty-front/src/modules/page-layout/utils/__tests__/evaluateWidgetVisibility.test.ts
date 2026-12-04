import { type AdditionalOperation, type RulesLogic } from 'json-logic-js';

import { EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT } from '@/conditional-availability/conditional-availability-user-context/constants/EmptyConditionalAvailabilityCurrentUserContext';
import { evaluateWidgetVisibility } from '@/page-layout/utils/evaluateWidgetVisibility';

describe('evaluateWidgetVisibility', () => {
  it('should return true (visible) when no conditionalDisplay is provided', () => {
    const result = evaluateWidgetVisibility({
      conditionalAvailabilityExpression: undefined,
      conditionalDisplay: undefined,
      context: {
        device: 'DESKTOP',
        selectedRecords: [],
        ...EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
      },
    });

    expect(result).toBe(true);
  });

  it('should return true (visible) when condition evaluates to true for MOBILE device', () => {
    const conditionalDisplay: RulesLogic = {
      and: [
        {
          '===': [{ var: 'device' }, 'MOBILE'],
        },
      ],
    };

    const result = evaluateWidgetVisibility({
      conditionalAvailabilityExpression: undefined,
      conditionalDisplay,
      context: {
        device: 'MOBILE',
        selectedRecords: [],
        ...EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
      },
    });

    expect(result).toBe(true);
  });

  it('should return false (hidden) when condition evaluates to false for DESKTOP device', () => {
    const conditionalDisplay: RulesLogic = {
      and: [
        {
          '===': [{ var: 'device' }, 'MOBILE'],
        },
      ],
    };

    const result = evaluateWidgetVisibility({
      conditionalAvailabilityExpression: undefined,
      conditionalDisplay,
      context: {
        device: 'DESKTOP',
        selectedRecords: [],
        ...EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
      },
    });

    expect(result).toBe(false);
  });

  it('should return true (visible) when condition evaluates to true for DESKTOP device', () => {
    const conditionalDisplay: RulesLogic = {
      and: [
        {
          '===': [{ var: 'device' }, 'DESKTOP'],
        },
      ],
    };

    const result = evaluateWidgetVisibility({
      conditionalAvailabilityExpression: undefined,
      conditionalDisplay,
      context: {
        device: 'DESKTOP',
        selectedRecords: [],
        ...EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
      },
    });

    expect(result).toBe(true);
  });

  it('should return false (hidden) when condition evaluates to false for MOBILE device', () => {
    const conditionalDisplay: RulesLogic = {
      and: [
        {
          '===': [{ var: 'device' }, 'DESKTOP'],
        },
      ],
    };

    const result = evaluateWidgetVisibility({
      conditionalAvailabilityExpression: undefined,
      conditionalDisplay,
      context: {
        device: 'MOBILE',
        selectedRecords: [],
        ...EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
      },
    });

    expect(result).toBe(false);
  });

  it('should handle OR conditions', () => {
    const conditionalDisplay: RulesLogic = {
      or: [
        {
          '===': [{ var: 'device' }, 'MOBILE'],
        },
        {
          '===': [{ var: 'device' }, 'DESKTOP'],
        },
      ],
    };

    const resultMobile = evaluateWidgetVisibility({
      conditionalAvailabilityExpression: undefined,
      conditionalDisplay,
      context: {
        device: 'MOBILE',
        selectedRecords: [],
        ...EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
      },
    });

    const resultDesktop = evaluateWidgetVisibility({
      conditionalAvailabilityExpression: undefined,
      conditionalDisplay,
      context: {
        device: 'DESKTOP',
        selectedRecords: [],
        ...EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
      },
    });

    expect(resultMobile).toBe(true);
    expect(resultDesktop).toBe(true);
  });

  it('should gate on the current member object write permission', () => {
    const conditionalDisplay: RulesLogic = {
      '===': [{ var: 'targetObjectWritePermissions.company' }, true],
    };

    const evaluate = (canWriteCompany: boolean) =>
      evaluateWidgetVisibility({
        conditionalAvailabilityExpression: undefined,
        conditionalDisplay,
        context: {
          device: 'DESKTOP',
          selectedRecords: [],
          ...EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
          targetObjectWritePermissions: { company: canWriteCompany },
        },
      });

    expect(evaluate(true)).toBe(true);
    expect(evaluate(false)).toBe(false);
  });

  it('should gate on the current member object read permission through a native rule', () => {
    const evaluate = (canReadCompany: boolean) =>
      evaluateWidgetVisibility({
        conditionalAvailabilityExpression: undefined,
        conditionalDisplay: undefined,
        conditionalAvailability: {
          type: 'VARIABLE',
          path: 'targetObjectReadPermissions.company',
        },
        context: {
          device: 'DESKTOP',
          selectedRecords: [],
          ...EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
          targetObjectReadPermissions: { company: canReadCompany },
        },
      });

    expect(evaluate(true)).toBe(true);
    expect(evaluate(false)).toBe(false);
  });

  it('should throw error for invalid operator', () => {
    const invalidConditionalDisplay: RulesLogic<AdditionalOperation> = {
      invalidOperator: 'test',
    };

    expect(() => {
      evaluateWidgetVisibility({
        conditionalAvailabilityExpression: undefined,
        conditionalDisplay: invalidConditionalDisplay,
        context: {
          device: 'DESKTOP',
          selectedRecords: [],
          ...EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
        },
      });
    }).toThrow();
  });

  describe('conditionalAvailabilityExpression', () => {
    it('should return true when expression matches MOBILE device', () => {
      const result = evaluateWidgetVisibility({
        conditionalAvailabilityExpression: 'device == "MOBILE"',
        conditionalDisplay: undefined,
        context: {
          device: 'MOBILE',
          selectedRecords: [],
          ...EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
        },
      });

      expect(result).toBe(true);
    });

    it('should return false when expression does not match MOBILE device', () => {
      const result = evaluateWidgetVisibility({
        conditionalAvailabilityExpression: 'device == "MOBILE"',
        conditionalDisplay: undefined,
        context: {
          device: 'DESKTOP',
          selectedRecords: [],
          ...EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
        },
      });

      expect(result).toBe(false);
    });

    it('should return true when expression matches DESKTOP device', () => {
      const result = evaluateWidgetVisibility({
        conditionalAvailabilityExpression: 'device == "DESKTOP"',
        conditionalDisplay: undefined,
        context: {
          device: 'DESKTOP',
          selectedRecords: [],
          ...EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
        },
      });

      expect(result).toBe(true);
    });

    it('should take priority over conditionalDisplay when both are set', () => {
      const conditionalDisplay: RulesLogic = {
        and: [
          {
            '===': [{ var: 'device' }, 'DESKTOP'],
          },
        ],
      };

      const result = evaluateWidgetVisibility({
        conditionalAvailabilityExpression: 'device == "MOBILE"',
        conditionalDisplay,
        context: {
          device: 'DESKTOP',
          selectedRecords: [],
          ...EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
        },
      });

      expect(result).toBe(false);
    });

    it('should fall through to conditionalDisplay when expression is null', () => {
      const conditionalDisplay: RulesLogic = {
        and: [
          {
            '===': [{ var: 'device' }, 'MOBILE'],
          },
        ],
      };

      const result = evaluateWidgetVisibility({
        conditionalAvailabilityExpression: null,
        conditionalDisplay,
        context: {
          device: 'DESKTOP',
          selectedRecords: [],
          ...EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
        },
      });

      expect(result).toBe(false);
    });

    it('should fall through to conditionalDisplay when expression is undefined', () => {
      const conditionalDisplay: RulesLogic = {
        and: [
          {
            '===': [{ var: 'device' }, 'DESKTOP'],
          },
        ],
      };

      const result = evaluateWidgetVisibility({
        conditionalAvailabilityExpression: undefined,
        conditionalDisplay,
        context: {
          device: 'DESKTOP',
          selectedRecords: [],
          ...EMPTY_CONDITIONAL_AVAILABILITY_CURRENT_USER_CONTEXT,
        },
      });

      expect(result).toBe(true);
    });
  });
});
