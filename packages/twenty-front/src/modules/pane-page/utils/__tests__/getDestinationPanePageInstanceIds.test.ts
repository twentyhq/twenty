import { INITIAL_PANE_PAGE_INSTANCE_IDS } from '@/pane-page/constants/InitialPanePageInstanceIds';
import { type PanePageHistoryEntry } from '@/pane-page/types/PanePageHistoryEntry';
import { getDestinationPanePageInstanceIds } from '@/pane-page/utils/getDestinationPanePageInstanceIds';

const currentPanePageHistoryEntry: PanePageHistoryEntry = {
  locationKey: 'location-1',
  pathname: '/objects/people',
  panePageInstanceIds: { first: 'page-1', second: null },
};

describe('getDestinationPanePageInstanceIds', () => {
  it('should give a new page to another pathname', () => {
    expect(
      getDestinationPanePageInstanceIds({
        currentPanePageHistoryEntry,
        destinationPathname: '/object/person/1',
        newPanePageInstanceId: 'page-2',
      }),
    ).toEqual({ first: 'page-2', second: null });
  });

  it('should keep the page when the pathname does not change', () => {
    expect(
      getDestinationPanePageInstanceIds({
        currentPanePageHistoryEntry,
        destinationPathname: '/objects/people',
        newPanePageInstanceId: 'page-2',
      }),
    ).toEqual({ first: 'page-1', second: null });
  });

  it('should keep the id of a moved page', () => {
    expect(
      getDestinationPanePageInstanceIds({
        currentPanePageHistoryEntry,
        destinationPathname: '/object/person/1',
        movedPanePageInstanceId: 'side-panel-page-1',
        newPanePageInstanceId: 'page-2',
      }),
    ).toEqual({ first: 'side-panel-page-1', second: null });
  });

  it('should use the initial page when no history entry is tracked', () => {
    expect(
      getDestinationPanePageInstanceIds({
        currentPanePageHistoryEntry: undefined,
        destinationPathname: '/objects/people',
        newPanePageInstanceId: 'page-2',
      }),
    ).toEqual(INITIAL_PANE_PAGE_INSTANCE_IDS);
  });
});
