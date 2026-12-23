import { getDashboardFilterOverridesToRestore } from '@/page-layout/dashboard-filters/utils/getDashboardFilterOverridesToRestore';
import {
  PageLayoutFilterType,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';

const PAST = { operand: ViewFilterOperand.IS_IN_PAST, value: '' };
const FUTURE = { operand: ViewFilterOperand.IS_IN_FUTURE, value: '' };

describe('getDashboardFilterOverridesToRestore', () => {
  it('should restore a pick that differs from the saved value', () => {
    expect(
      getDashboardFilterOverridesToRestore({
        lastDashboardFilterOverrides: { period: FUTURE },
        filters: [
          { id: 'period', type: PageLayoutFilterType.DATE, defaultValue: PAST },
        ],
      }),
    ).toEqual({ period: FUTURE });
  });

  it('should restore nothing after a reset', () => {
    expect(
      getDashboardFilterOverridesToRestore({
        lastDashboardFilterOverrides: {},
        filters: [
          { id: 'period', type: PageLayoutFilterType.DATE, defaultValue: PAST },
        ],
      }),
    ).toEqual({});
  });

  it('should drop a pick for a deleted filter', () => {
    expect(
      getDashboardFilterOverridesToRestore({
        lastDashboardFilterOverrides: { deleted: FUTURE, period: FUTURE },
        filters: [
          { id: 'period', type: PageLayoutFilterType.DATE, defaultValue: PAST },
        ],
      }),
    ).toEqual({ period: FUTURE });
  });

  it('should drop a pick that now equals the saved value', () => {
    expect(
      getDashboardFilterOverridesToRestore({
        lastDashboardFilterOverrides: { period: FUTURE },
        filters: [
          {
            id: 'period',
            type: PageLayoutFilterType.DATE,
            defaultValue: FUTURE,
          },
        ],
      }),
    ).toEqual({ period: undefined });
  });

  it('should drop an empty pick for a filter saved without a value', () => {
    expect(
      getDashboardFilterOverridesToRestore({
        lastDashboardFilterOverrides: {
          name: { operand: ViewFilterOperand.CONTAINS, value: '' },
        },
        filters: [
          { id: 'name', type: PageLayoutFilterType.TEXT, defaultValue: null },
        ],
      }),
    ).toEqual({ name: undefined });
  });
});
