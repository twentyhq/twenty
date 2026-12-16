import { getDashboardFilterSearchParams } from '@/page-layout/dashboard-filters/utils/getDashboardFilterSearchParams';
import { ViewFilterOperand } from '~/generated-metadata/graphql';

describe('getDashboardFilterSearchParams', () => {
  it('should replace the filter values and keep the other params', () => {
    const searchParams = getDashboardFilterSearchParams({
      searchParams: new URLSearchParams(
        'viewId=view&pageFilter[period][IS_TODAY]=&pageFilter[stale][IS]=x',
      ),
      overrides: {
        period: { operand: ViewFilterOperand.IS, value: '2026-12-05' },
        stage: undefined,
      },
    });

    expect([...searchParams.entries()]).toEqual([
      ['viewId', 'view'],
      ['pageFilter[period][IS]', '2026-12-05'],
    ]);
  });
});
