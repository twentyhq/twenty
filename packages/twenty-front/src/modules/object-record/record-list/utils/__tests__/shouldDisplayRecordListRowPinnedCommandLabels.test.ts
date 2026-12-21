import { shouldDisplayRecordListRowPinnedCommandLabels } from '@/object-record/record-list/utils/shouldDisplayRecordListRowPinnedCommandLabels';

describe('shouldDisplayRecordListRowPinnedCommandLabels', () => {
  const pinnedCommandLabels = ['Done', 'Snooze'];

  it('should display labels while the label identifier keeps its width', () => {
    expect(
      shouldDisplayRecordListRowPinnedCommandLabels({
        rowWidth: 356,
        isCompact: true,
        pinnedCommandLabels,
      }),
    ).toBe(true);
  });

  it('should hide labels once they would shrink the label identifier', () => {
    expect(
      shouldDisplayRecordListRowPinnedCommandLabels({
        rowWidth: 355,
        isCompact: true,
        pinnedCommandLabels,
      }),
    ).toBe(false);
  });

  it('reserves the avatar column beside the title in split view', () => {
    expect(
      shouldDisplayRecordListRowPinnedCommandLabels({
        rowWidth: 400,
        isCompact: false,
        pinnedCommandLabels,
      }),
    ).toBe(false);
  });
});
