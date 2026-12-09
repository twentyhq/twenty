import { type PanePageHistoryEntry } from '@/pane-page/types/PanePageHistoryEntry';
import { type PanePageIds } from '@/pane-page/types/PanePageIds';
import { getReleasedPanePageIds } from '@/pane-page/utils/getReleasedPanePageIds';

const buildPanePageHistoryEntry = (
  panePageIds: PanePageIds,
): PanePageHistoryEntry => ({
  locationKey: `${panePageIds.first}-${panePageIds.second}`,
  pathname: '/objects/companies',
  search: '',
  hash: '',
  panePageIds,
});

const COMPANIES_ENTRY = buildPanePageHistoryEntry({
  first: 'companies-page',
  second: null,
});
const COMPANIES_BESIDE_RECORD_ENTRY = buildPanePageHistoryEntry({
  first: 'companies-page',
  second: 'record-page',
});
const PEOPLE_ENTRY = buildPanePageHistoryEntry({
  first: 'people-page',
  second: null,
});

describe('getReleasedPanePageIds', () => {
  it('releases the pages of forward entries cut by a new navigation', () => {
    expect(
      getReleasedPanePageIds({
        previousPanePageHistory: {
          entries: [COMPANIES_ENTRY, COMPANIES_BESIDE_RECORD_ENTRY],
          currentEntryIndex: 0,
        },
        panePageHistory: {
          entries: [COMPANIES_ENTRY, PEOPLE_ENTRY],
          currentEntryIndex: 1,
        },
      }),
    ).toEqual(['record-page']);
  });

  it('keeps every page that Back or Forward can still reach', () => {
    expect(
      getReleasedPanePageIds({
        previousPanePageHistory: {
          entries: [COMPANIES_ENTRY, PEOPLE_ENTRY],
          currentEntryIndex: 1,
        },
        panePageHistory: {
          entries: [COMPANIES_ENTRY, PEOPLE_ENTRY],
          currentEntryIndex: 0,
        },
      }),
    ).toEqual([]);
  });
});
