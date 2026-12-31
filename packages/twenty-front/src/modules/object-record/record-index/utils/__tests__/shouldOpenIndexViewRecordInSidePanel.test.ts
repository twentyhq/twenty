import { shouldOpenIndexViewRecordInSidePanel } from '@/object-record/record-index/utils/shouldOpenIndexViewRecordInSidePanel';
import { ContextStorePageType, OpenRecordIn } from 'twenty-shared/types';

describe('shouldOpenIndexViewRecordInSidePanel', () => {
  it.each([
    [OpenRecordIn.SIDE_PANEL, true],
    [OpenRecordIn.SPLIT_VIEW, false],
    [OpenRecordIn.RECORD_PAGE, false],
  ])('follows where records open (%s)', (openRecordIn, expected) => {
    expect(
      shouldOpenIndexViewRecordInSidePanel({
        openRecordIn,
        shouldOpenBesideCurrentPage: false,
        pageType: ContextStorePageType.Index,
      }),
    ).toBe(expected);
  });

  it('leaves the side panel on a record index page when asked to open beside it', () => {
    expect(
      shouldOpenIndexViewRecordInSidePanel({
        openRecordIn: OpenRecordIn.SIDE_PANEL,
        shouldOpenBesideCurrentPage: true,
        pageType: ContextStorePageType.Index,
      }),
    ).toBe(false);
  });

  it('keeps the side panel for a widget row, which has no page to open beside', () => {
    expect(
      shouldOpenIndexViewRecordInSidePanel({
        openRecordIn: OpenRecordIn.RECORD_PAGE,
        shouldOpenBesideCurrentPage: true,
        pageType: null,
      }),
    ).toBe(true);
  });
});
