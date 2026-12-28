import { shouldDisplayRecordListRowPinnedCommandLabels } from '@/object-record/record-list/utils/shouldDisplayRecordListRowPinnedCommandLabels';

describe('shouldDisplayRecordListRowPinnedCommandLabels', () => {
  const pinnedCommandLabels = ['Done', 'Snooze'];

  it.each([true, false])(
    'hides labels in split view even when they fit (isCompact: %s)',
    (isCompact) => {
      expect(
        shouldDisplayRecordListRowPinnedCommandLabels({
          rowWidth: 800,
          isCompact,
          isInSplitView: true,
          pinnedCommandLabels,
        }),
      ).toBe(false);
    },
  );

  it('should display labels while the label identifier keeps its width', () => {
    expect(
      shouldDisplayRecordListRowPinnedCommandLabels({
        rowWidth: 356,
        isCompact: true,
        isInSplitView: false,
        pinnedCommandLabels,
      }),
    ).toBe(true);
  });

  it('should hide labels once they would shrink the label identifier', () => {
    expect(
      shouldDisplayRecordListRowPinnedCommandLabels({
        rowWidth: 355,
        isCompact: true,
        isInSplitView: false,
        pinnedCommandLabels,
      }),
    ).toBe(false);
  });

  it('reserves the avatar column beside the title in two-line rows', () => {
    expect(
      shouldDisplayRecordListRowPinnedCommandLabels({
        rowWidth: 400,
        isCompact: false,
        isInSplitView: false,
        pinnedCommandLabels,
      }),
    ).toBe(false);
  });
});
