import { getSplitViewPathAfterSecondPaneClose } from '@/object-record/record-split-view/utils/getSplitViewPathAfterSecondPaneClose';

const RECORD_LOCATION = {
  pathname: '/object/company/acme',
  search: '?tab=notes',
  hash: '#activity',
};

describe('getSplitViewPathAfterSecondPaneClose', () => {
  it('leaves a list alone', () => {
    expect(
      getSplitViewPathAfterSecondPaneClose({
        firstPaneLocation: {
          pathname: '/objects/companies',
          search: '?viewId=customers',
          hash: '',
        },
        firstPaneOriginListPath: '/objects/people',
      }),
    ).toBe('/objects/companies?viewId=customers');
  });

  it('returns a record beside its origin list', () => {
    expect(
      getSplitViewPathAfterSecondPaneClose({
        firstPaneLocation: RECORD_LOCATION,
        firstPaneOriginListPath: '/objects/companies?viewId=customers',
      }),
    ).toBe(
      '/objects/companies/split/object/company/acme?viewId=customers&split.query.tab=notes&split.urlFragment=activity',
    );
  });

  it.each([undefined, '/settings/profile'])(
    'leaves a record alone when its origin list is %s',
    (firstPaneOriginListPath) => {
      expect(
        getSplitViewPathAfterSecondPaneClose({
          firstPaneLocation: RECORD_LOCATION,
          firstPaneOriginListPath,
        }),
      ).toBe('/object/company/acme?tab=notes#activity');
    },
  );
});
