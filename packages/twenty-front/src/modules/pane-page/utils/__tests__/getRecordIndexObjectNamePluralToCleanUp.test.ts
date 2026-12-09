import { getRecordIndexObjectNamePluralToCleanUp } from '@/pane-page/utils/getRecordIndexObjectNamePluralToCleanUp';

const COMPANIES_LIST_PANE_PAGE = {
  id: 'companies-list-pane-page-id',
  pathname: '/objects/companies',
};

describe('getRecordIndexObjectNamePluralToCleanUp', () => {
  it('returns the object of a list that is no longer displayed', () => {
    expect(
      getRecordIndexObjectNamePluralToCleanUp({
        previousPanePage: COMPANIES_LIST_PANE_PAGE,
        panePageIds: { first: 'record-pane-page-id', second: null },
      }),
    ).toBe('companies');
  });

  it('returns null while the list stays displayed in a pane', () => {
    expect(
      getRecordIndexObjectNamePluralToCleanUp({
        previousPanePage: COMPANIES_LIST_PANE_PAGE,
        panePageIds: {
          first: COMPANIES_LIST_PANE_PAGE.id,
          second: 'record-pane-page-id',
        },
      }),
    ).toBeNull();
  });

  it('returns null for a page that is not a list', () => {
    expect(
      getRecordIndexObjectNamePluralToCleanUp({
        previousPanePage: {
          id: 'record-pane-page-id',
          pathname: '/object/company/company-record-id',
        },
        panePageIds: { first: 'settings-pane-page-id', second: null },
      }),
    ).toBeNull();
  });
});
