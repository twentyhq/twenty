import { getDashboardFilterOverridesFromSearchParams } from '@/page-layout/dashboard-filters/utils/getDashboardFilterOverridesFromSearchParams';
import {
  PageLayoutFilterType,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';

const WORKSPACE_MEMBER_ID = '20202020-0687-4c41-b707-ed1bfca972a7';

const ME_VALUE = JSON.stringify({
  isCurrentWorkspaceMemberSelected: true,
  selectedRecordIds: [WORKSPACE_MEMBER_ID],
});

const FILTERS = [
  { id: 'period', type: PageLayoutFilterType.DATE },
  { id: 'stage', type: PageLayoutFilterType.SELECT },
  {
    id: 'owner',
    type: PageLayoutFilterType.RELATION,
    targetObjectMetadataId: 'workspace-member-object',
  },
  {
    id: 'company',
    type: PageLayoutFilterType.RELATION,
    targetObjectMetadataId: 'company-object',
  },
  { id: 'amount', type: PageLayoutFilterType.NUMBER },
  { id: 'name', type: PageLayoutFilterType.TEXT },
  { id: 'visa', type: PageLayoutFilterType.BOOLEAN },
];

const OBJECT_METADATA_ITEMS_BY_ID = new Map([
  ['workspace-member-object', { nameSingular: 'workspaceMember' }],
  ['company-object', { nameSingular: 'company' }],
]);

const getOverrides = (search: string) =>
  getDashboardFilterOverridesFromSearchParams({
    searchParams: new URLSearchParams(search),
    filters: FILTERS,
    objectMetadataItemsById: OBJECT_METADATA_ITEMS_BY_ID,
  });

const toSearch = (params: Record<string, string>) =>
  new URLSearchParams(params).toString();

describe('getDashboardFilterOverridesFromSearchParams', () => {
  it('should read a value of every filter type', () => {
    const ownerValue = ME_VALUE;

    expect(
      getOverrides(
        toSearch({
          'pageLayoutFilter[period][IS]': '2026-12-05',
          'pageLayoutFilter[stage][IS]': '["MEETING",""]',
          'pageLayoutFilter[owner][IS]': ownerValue,
          'pageLayoutFilter[amount][GREATER_THAN_OR_EQUAL]': '1000',
          'pageLayoutFilter[name][CONTAINS]': 'ipad',
          'pageLayoutFilter[visa][IS]': '',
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
      getOverrides(toSearch({ 'pageLayoutFilter[deleted][IS_TODAY]': '' })),
    ).toEqual({});
  });

  it('should ignore an operand the filter type does not offer', () => {
    expect(
      getOverrides(
        toSearch({
          'pageLayoutFilter[amount][IS_NOT]': '100',
          'pageLayoutFilter[name][IS]': 'ipad',
        }),
      ),
    ).toEqual({});
  });

  it('should read a relative date', () => {
    expect(
      getOverrides(
        toSearch({ 'pageLayoutFilter[period][IS_RELATIVE]': 'PAST_7_DAY' }),
      ),
    ).toEqual({
      period: { operand: ViewFilterOperand.IS_RELATIVE, value: 'PAST_7_DAY' },
    });
  });

  it('should ignore a value the operand does not accept', () => {
    expect(
      getOverrides(
        toSearch({
          'pageLayoutFilter[amount][GREATER_THAN_OR_EQUAL]': 'a lot',
          'pageLayoutFilter[name][CONTAINS]': 'ipad',
        }),
      ),
    ).toEqual({ name: { operand: ViewFilterOperand.CONTAINS, value: 'ipad' } });
  });

  it('should ignore a filter given more than one operand', () => {
    expect(
      getOverrides(
        toSearch({
          'pageLayoutFilter[period][IS_TODAY]': '',
          'pageLayoutFilter[period][IS_IN_PAST]': '',
        }),
      ),
    ).toEqual({});
  });

  it('should ignore relation values the server rejects', () => {
    expect(
      getOverrides(
        toSearch({
          'pageLayoutFilter[owner][IS_EMPTY]': ME_VALUE,
          'pageLayoutFilter[company][IS]': ME_VALUE,
        }),
      ),
    ).toEqual({});
  });

  it('should keep the valid picks when another param is malformed', () => {
    expect(
      getOverrides(
        'pageLayoutFilter[period][GTE]=x&pageLayoutFilter[stage][IS][nested]=x&pageLayoutFilter[name][CONTAINS]=ipad',
      ),
    ).toEqual({ name: { operand: ViewFilterOperand.CONTAINS, value: 'ipad' } });
  });
});
