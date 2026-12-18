import { resolvePath } from 'react-router-dom';

import { getPanePathnames } from '@/pane-page/utils/getPanePathnames';
import { getHistoryDeltaToSplitViewOrigin } from '@/pane-page/utils/getHistoryDeltaToSplitViewOrigin';

const COMPANIES_PATH = '/objects/companies?viewId=customers';
const ACME_PATH = '/object/company/acme';
const COMPANIES_WITH_ACME_PATH = `/objects/companies/split${ACME_PATH}?viewId=customers`;
const ACME_WITH_JANE_PATH = `${ACME_PATH}/split/object/person/jane`;
const ACME_WITH_JANE_NOTES_PATH = `${ACME_WITH_JANE_PATH}?split.query.tab=notes`;
const ACME_WITH_DEAL_PATH = `${ACME_PATH}/split/object/opportunity/deal`;
const ACME_WITH_TASK_PATH = `${ACME_PATH}/split/object/task/follow-up`;

const createHistoryEntry = (path: string) => {
  const location = resolvePath(path);
  const panePathnames = getPanePathnames(location.pathname);

  return {
    ...location,
    locationKey: path,
    panePageIds: {
      first: panePathnames.first ?? location.pathname,
      second: panePathnames.second,
    },
  };
};

const recordNavigationEntries = [
  COMPANIES_PATH,
  COMPANIES_WITH_ACME_PATH,
  ACME_WITH_JANE_PATH,
  ACME_WITH_JANE_NOTES_PATH,
  ACME_WITH_DEAL_PATH,
  ACME_WITH_TASK_PATH,
].map(createHistoryEntry);

describe('getHistoryDeltaToSplitViewOrigin', () => {
  it('closes directly to the index split after several related records', () => {
    expect(
      getHistoryDeltaToSplitViewOrigin({
        entries: recordNavigationEntries,
        currentEntryIndex: 5,
      }),
    ).toBe(-4);
  });

  it('ignores forward entries when closing from a record tab', () => {
    expect(
      getHistoryDeltaToSplitViewOrigin({
        entries: recordNavigationEntries,
        currentEntryIndex: 3,
      }),
    ).toBe(-2);
  });

  it('closes to the original index when a search term was re-encoded in the split URL', () => {
    const entries = [
      `${COMPANIES_PATH}&search=New%20York`,
      `${COMPANIES_WITH_ACME_PATH}&search=New+York`,
    ].map(createHistoryEntry);

    expect(
      getHistoryDeltaToSplitViewOrigin({ entries, currentEntryIndex: 1 }),
    ).toBe(-1);
  });

  it('keeps the current index view when the user changed it in split view', () => {
    const entries = [
      '/objects/companies?viewId=partners',
      COMPANIES_WITH_ACME_PATH,
    ].map(createHistoryEntry);

    expect(
      getHistoryDeltaToSplitViewOrigin({ entries, currentEntryIndex: 1 }),
    ).toBeNull();
  });

  it('stops at the full record page even if the same record was previously split', () => {
    const entries = [
      COMPANIES_WITH_ACME_PATH,
      ACME_PATH,
      ACME_WITH_JANE_PATH,
      ACME_WITH_DEAL_PATH,
    ].map(createHistoryEntry);

    expect(
      getHistoryDeltaToSplitViewOrigin({ entries, currentEntryIndex: 3 }),
    ).toBe(-2);
  });

  it('falls back to the first pane for a direct split link', () => {
    expect(
      getHistoryDeltaToSplitViewOrigin({
        entries: [createHistoryEntry(ACME_WITH_TASK_PATH)],
        currentEntryIndex: 0,
      }),
    ).toBeNull();
  });
});
