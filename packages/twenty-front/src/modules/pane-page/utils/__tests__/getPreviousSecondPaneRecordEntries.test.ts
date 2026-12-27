import { createPanePageHistoryEntry } from '@/pane-page/testing/createPanePageHistoryEntry';
import { getPreviousSecondPaneRecordEntries } from '@/pane-page/utils/getPreviousSecondPaneRecordEntries';

const ACME_PATH = '/object/company/acme';
const ACME_WITH_JANE_PATH = `${ACME_PATH}/split/object/person/jane`;
const ACME_WITH_JANE_NOTES_PATH = `${ACME_WITH_JANE_PATH}?split.query.tab=notes`;
const ACME_WITH_DEAL_PATH = `${ACME_PATH}/split/object/opportunity/deal`;

const entries = [
  '/object/company/globex/split/object/person/alex',
  ACME_WITH_JANE_PATH,
  ACME_WITH_JANE_NOTES_PATH,
  ACME_WITH_DEAL_PATH,
  `${ACME_PATH}/split/object/task/follow-up`,
].map(createPanePageHistoryEntry);

describe('getPreviousSecondPaneRecordEntries', () => {
  it('links each previous record in the current split to its latest tab', () => {
    expect(
      getPreviousSecondPaneRecordEntries({ entries, currentEntryIndex: 4 }),
    ).toEqual([
      {
        recordId: 'jane',
        href: ACME_WITH_JANE_NOTES_PATH,
        historyOffsetFromCurrentEntry: -2,
      },
      {
        recordId: 'deal',
        href: ACME_WITH_DEAL_PATH,
        historyOffsetFromCurrentEntry: -1,
      },
    ]);
  });

  it('ignores forward entries and earlier tabs of the current record after Back', () => {
    expect(
      getPreviousSecondPaneRecordEntries({ entries, currentEntryIndex: 2 }),
    ).toEqual([]);
  });

  it('starts a new trail when the same company reopens split view', () => {
    const reopenedEntries = [
      ACME_WITH_JANE_PATH,
      ACME_PATH,
      ACME_WITH_DEAL_PATH,
    ].map(createPanePageHistoryEntry);

    expect(
      getPreviousSecondPaneRecordEntries({
        entries: reopenedEntries,
        currentEntryIndex: 2,
      }),
    ).toEqual([]);
  });
});
