import { getDashboardFilterOverridesWithValue } from '@/page-layout/dashboard-filters/utils/getDashboardFilterOverridesWithValue';
import { ViewFilterOperand } from '~/generated-metadata/graphql';

const IS_IN_PAST = { operand: ViewFilterOperand.IS_IN_PAST, value: '' };
const IS_TODAY = { operand: ViewFilterOperand.IS_TODAY, value: '' };

describe('getDashboardFilterOverridesWithValue', () => {
  it('should keep a value that differs from the saved one', () => {
    expect(
      getDashboardFilterOverridesWithValue({
        overrides: { 'other-filter': IS_TODAY },
        filterId: 'reporting-period',
        value: IS_TODAY,
        savedValue: {
          __typename: 'PageLayoutFilterDefaultValue',
          ...IS_IN_PAST,
        },
      }),
    ).toEqual({ 'other-filter': IS_TODAY, 'reporting-period': IS_TODAY });
  });

  it('should keep a date that differs from the saved one', () => {
    const pickedDay = { operand: ViewFilterOperand.IS, value: '2026-12-05' };

    expect(
      getDashboardFilterOverridesWithValue({
        overrides: {},
        filterId: 'reporting-period',
        value: pickedDay,
        savedValue: {
          __typename: 'PageLayoutFilterDefaultValue',
          operand: ViewFilterOperand.IS,
          value: '2026-12-04',
        },
      })['reporting-period'],
    ).toEqual(pickedDay);
  });

  it('should drop the override when the viewer goes back to the saved value', () => {
    expect(
      getDashboardFilterOverridesWithValue({
        overrides: { 'reporting-period': IS_TODAY },
        filterId: 'reporting-period',
        value: IS_IN_PAST,
        savedValue: {
          __typename: 'PageLayoutFilterDefaultValue',
          ...IS_IN_PAST,
        },
      })['reporting-period'],
    ).toBeUndefined();
  });
});
