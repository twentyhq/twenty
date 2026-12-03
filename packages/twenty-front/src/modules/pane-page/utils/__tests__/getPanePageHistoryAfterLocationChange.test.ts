import { NavigationType } from 'react-router-dom';

import { type PanePageHistory } from '@/pane-page/types/PanePageHistory';
import { type PanePageHistoryEntry } from '@/pane-page/types/PanePageHistoryEntry';
import { getPanePageHistoryAfterLocationChange } from '@/pane-page/utils/getPanePageHistoryAfterLocationChange';

const buildPanePageHistoryEntry = (index: number): PanePageHistoryEntry => ({
  locationKey: `location-${index}`,
  pathname: `/pathname-${index}`,
  panePageInstanceIds: { first: `page-${index}`, second: null },
});

const firstEntry = buildPanePageHistoryEntry(1);
const secondEntry = buildPanePageHistoryEntry(2);
const thirdEntry = buildPanePageHistoryEntry(3);
const newEntry = buildPanePageHistoryEntry(4);

const panePageHistory: PanePageHistory = {
  entries: [firstEntry, secondEntry, thirdEntry],
  currentEntryIndex: 1,
};

describe('getPanePageHistoryAfterLocationChange', () => {
  it('should drop the forward entries on push', () => {
    expect(
      getPanePageHistoryAfterLocationChange({
        panePageHistory,
        historyAction: NavigationType.Push,
        panePageHistoryEntry: newEntry,
      }),
    ).toEqual({
      entries: [firstEntry, secondEntry, newEntry],
      currentEntryIndex: 2,
    });
  });

  it('should swap the current entry on replace', () => {
    expect(
      getPanePageHistoryAfterLocationChange({
        panePageHistory,
        historyAction: NavigationType.Replace,
        panePageHistoryEntry: newEntry,
      }),
    ).toEqual({
      entries: [firstEntry, newEntry, thirdEntry],
      currentEntryIndex: 1,
    });
  });

  it('should find a known entry again on back and forward', () => {
    expect(
      getPanePageHistoryAfterLocationChange({
        panePageHistory,
        historyAction: NavigationType.Pop,
        panePageHistoryEntry: {
          ...thirdEntry,
          panePageInstanceIds: newEntry.panePageInstanceIds,
        },
      }),
    ).toEqual({
      entries: [firstEntry, secondEntry, thirdEntry],
      currentEntryIndex: 2,
    });
  });

  it('should restart from an unknown entry on back and forward', () => {
    expect(
      getPanePageHistoryAfterLocationChange({
        panePageHistory,
        historyAction: NavigationType.Pop,
        panePageHistoryEntry: newEntry,
      }),
    ).toEqual({ entries: [newEntry], currentEntryIndex: 0 });
  });
});
