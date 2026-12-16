import { getDashboardFilterOverridesFromSearchParams } from '@/page-layout/dashboard-filters/utils/getDashboardFilterOverridesFromSearchParams';
import {
  PageLayoutFilterType,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';

const WORKSPACE_MEMBER_ID = '20202020-0687-4c41-b707-ed1bfca972a7';

const FILTERS = [
  { id: 'period', type: PageLayoutFilterType.DATE },
  { id: 'stage', type: PageLayoutFilterType.SELECT },
  { id: 'owner', type: PageLayoutFilterType.RELATION },
  { id: 'amount', type: PageLayoutFilterType.NUMBER },
  { id: 'name', type: PageLayoutFilterType.TEXT },
  { id: 'visa', type: PageLayoutFilterType.BOOLEAN },
];

const getOverrides = (search: string) =>
  getDashboardFilterOverridesFromSearchParams({
    searchParams: new URLSearchParams(search),
    filters: FILTERS,
  });

const toSearch = (params: Record<string, string>) =>
  new URLSearchParams(params).toString();

describe('getDashboardFilterOverridesFromSearchParams', () => {
  it('should read a value of every filter type', () => {
    const ownerValue = JSON.stringify({
      isCurrentWorkspaceMemberSelected: true,
      selectedRecordIds: [WORKSPACE_MEMBER_ID],
    });

    expect(
      getOverrides(
        toSearch({
          'pageFilter[period][IS]': '2026-12-05',
          'pageFilter[stage][IS]': '["MEETING",""]',
          'pageFilter[owner][IS]': ownerValue,
          'pageFilter[amount][GREATER_THAN_OR_EQUAL]': '1000',
          'pageFilter[name][CONTAINS]': 'ipad',
          'pageFilter[visa][IS]': '',
        }),
      ),
    ).toEqual({
      period: { operand: ViewFilterOperand.IS, value: '2026-12-05' },
      stage: { operand: ViewFilterOperand.IS, value: '["MEETING",""]' },
      owner: { operand: ViewFilterOperand.IS, value: ownerValue },
      amount: {
        operand: ViewFilterOperand.GREATER_THAN_OR_EQUAL,
        value: '1000',
      },
      name: { operand: ViewFilterOperand.CONTAINS, value: 'ipad' },
      visa: { operand: ViewFilterOperand.IS, value: '' },
    });
  });

  it('should ignore filters that are not on the page layout', () => {
    expect(
      getOverrides(toSearch({ 'pageFilter[deleted][IS_TODAY]': '' })),
    ).toEqual({});
  });

  it('should ignore an operand the filter type does not offer', () => {
    expect(
      getOverrides(
        toSearch({
          'pageFilter[period][IS_RELATIVE]': 'PAST_7_DAY',
          'pageFilter[name][IS]': 'ipad',
        }),
      ),
    ).toEqual({});
  });

  it('should ignore a value the operand does not accept', () => {
    expect(
      getOverrides(
        toSearch({
          'pageFilter[amount][GREATER_THAN_OR_EQUAL]': 'a lot',
          'pageFilter[name][CONTAINS]': 'ipad',
        }),
      ),
    ).toEqual({ name: { operand: ViewFilterOperand.CONTAINS, value: 'ipad' } });
  });

  it('should ignore a filter given more than one operand', () => {
    expect(
      getOverrides(
        toSearch({
          'pageFilter[period][IS_TODAY]': '',
          'pageFilter[period][IS_IN_PAST]': '',
        }),
      ),
    ).toEqual({});
  });

  it('should ignore everything when the params are not filter values', () => {
    expect(getOverrides('pageFilter[period][IS_TODAY][nested]=x')).toEqual({});
  });
});
