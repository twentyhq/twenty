import { getSidePanelSearchRecordsToDisplay } from '@/side-panel/pages/search/utils/getSidePanelSearchRecordsToDisplay';

describe('getSidePanelSearchRecordsToDisplay', () => {
  it('displays settled search records and allows keeping them for the next search', () => {
    expect(
      getSidePanelSearchRecordsToDisplay({
        searchRecords: ['acme'],
        searchInput: 'acm',
        isLoading: false,
        isSearchSkipped: false,
        hasSearchSettledSinceLastSkip: false,
        displayedSearchInput: '',
      }),
    ).toEqual({
      hasSearchSettledSinceLastSkip: true,
      searchRecordsToDisplay: ['acme'],
      displayedSearchInput: 'acm',
    });
  });

  it('keeps previous search records and their search input while the next search is loading', () => {
    expect(
      getSidePanelSearchRecordsToDisplay({
        searchRecords: ['acme'],
        searchInput: 'acme corp',
        isLoading: true,
        isSearchSkipped: false,
        hasSearchSettledSinceLastSkip: true,
        displayedSearchInput: 'acme',
      }),
    ).toEqual({
      hasSearchSettledSinceLastSkip: true,
      searchRecordsToDisplay: ['acme'],
      displayedSearchInput: 'acme',
    });
  });

  it('keeps the empty search input while the first search after it is loading', () => {
    expect(
      getSidePanelSearchRecordsToDisplay({
        searchRecords: ['recent record'],
        searchInput: 'j',
        isLoading: true,
        isSearchSkipped: false,
        hasSearchSettledSinceLastSkip: true,
        displayedSearchInput: '',
      }).displayedSearchInput,
    ).toBe('');
  });

  it('forgets previous search records once the search is skipped', () => {
    expect(
      getSidePanelSearchRecordsToDisplay({
        searchRecords: [],
        searchInput: '',
        isLoading: false,
        isSearchSkipped: true,
        hasSearchSettledSinceLastSkip: true,
        displayedSearchInput: 'acme',
      }),
    ).toEqual({
      hasSearchSettledSinceLastSkip: false,
      searchRecordsToDisplay: [],
      displayedSearchInput: '',
    });
  });

  it('hides search records from before a skipped search while the next search is loading', () => {
    expect(
      getSidePanelSearchRecordsToDisplay({
        searchRecords: ['acme'],
        searchInput: 'acme',
        isLoading: true,
        isSearchSkipped: false,
        hasSearchSettledSinceLastSkip: false,
        displayedSearchInput: '',
      }),
    ).toEqual({
      hasSearchSettledSinceLastSkip: false,
      searchRecordsToDisplay: [],
      displayedSearchInput: '',
    });
  });
});
