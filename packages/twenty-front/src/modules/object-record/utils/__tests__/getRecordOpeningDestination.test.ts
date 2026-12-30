import { getRecordOpeningDestination } from '@/object-record/utils/getRecordOpeningDestination';
import { OpenRecordIn, SidePanelPages } from 'twenty-shared/types';

const getDestination = (
  overrides: Partial<Parameters<typeof getRecordOpeningDestination>[0]>,
) =>
  getRecordOpeningDestination({
    openRecordIn: OpenRecordIn.SIDE_PANEL,
    isInSidePanel: false,
    shouldResetSidePanelNavigationStack: true,
    currentSidePanelPage: SidePanelPages.CommandMenuDisplay,
    ...overrides,
  });

describe('getRecordOpeningDestination', () => {
  it('opens in the side panel for members who chose it, resetting its stack on request', () => {
    expect(getDestination({})).toEqual({
      type: 'side-panel',
      shouldResetNavigationStack: true,
    });
  });

  it('stacks on the side panel when opened from inside it, whatever the preference', () => {
    expect(
      getDestination({
        isInSidePanel: true,
        openRecordIn: OpenRecordIn.RECORD_PAGE,
      }),
    ).toEqual({ type: 'side-panel', shouldResetNavigationStack: false });
  });

  it.each([OpenRecordIn.RECORD_PAGE, OpenRecordIn.SPLIT_VIEW])(
    'opens the show page and closes the side panel (%s)',
    (openRecordIn) => {
      expect(getDestination({ openRecordIn })).toEqual({
        type: 'show-page',
        shouldCloseSidePanel: true,
      });
    },
  );

  it('keeps the Ask AI side panel open when opening the show page', () => {
    expect(
      getDestination({
        openRecordIn: OpenRecordIn.RECORD_PAGE,
        currentSidePanelPage: SidePanelPages.AskAI,
      }),
    ).toEqual({ type: 'show-page', shouldCloseSidePanel: false });
  });
});
