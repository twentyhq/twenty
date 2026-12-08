import { getDashboardFilterOverridesWithValue } from '@/page-layout/dashboard-filters/utils/getDashboardFilterOverridesWithValue';
import { ViewFilterOperand } from '~/generated-metadata/graphql';

const defaultValue = { operand: ViewFilterOperand.IS, value: '2026-12-04' };
const otherOverride = { operand: ViewFilterOperand.IS_TODAY, value: '' };

describe('getDashboardFilterOverridesWithValue', () => {
  it('should store a value that differs from the saved default', () => {
    const value = { operand: ViewFilterOperand.IS_IN_PAST, value: '' };

    expect(
      getDashboardFilterOverridesWithValue({
        overrides: { 'other-filter': otherOverride },
        filterId: 'reporting-period',
        value,
        defaultValue,
      }),
    ).toEqual({ 'other-filter': otherOverride, 'reporting-period': value });
  });

  it('should store a cleared value when the filter has a saved default', () => {
    expect(
      getDashboardFilterOverridesWithValue({
        overrides: {},
        filterId: 'reporting-period',
        value: null,
        defaultValue,
      }),
    ).toEqual({ 'reporting-period': null });
  });

  it('should drop the override when the value is back to the saved default', () => {
    expect(
      getDashboardFilterOverridesWithValue({
        overrides: {
          'other-filter': otherOverride,
          'reporting-period': otherOverride,
        },
        filterId: 'reporting-period',
        value: { ...defaultValue },
        defaultValue,
      }),
    ).toEqual({ 'other-filter': otherOverride });
  });

  it('should drop the override when a filter without a default is cleared', () => {
    expect(
      getDashboardFilterOverridesWithValue({
        overrides: { 'reporting-period': otherOverride },
        filterId: 'reporting-period',
        value: null,
        defaultValue: null,
      }),
    ).toEqual({});
  });
});
