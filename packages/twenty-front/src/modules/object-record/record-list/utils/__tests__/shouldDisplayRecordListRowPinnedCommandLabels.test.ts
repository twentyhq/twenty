import { shouldDisplayRecordListRowPinnedCommandLabels } from '@/object-record/record-list/utils/shouldDisplayRecordListRowPinnedCommandLabels';

describe('shouldDisplayRecordListRowPinnedCommandLabels', () => {
  const pinnedCommandLabels = ['Done', 'Snooze'];

  it('should display labels while the label identifier keeps its width', () => {
    expect(
      shouldDisplayRecordListRowPinnedCommandLabels({
        rowWidth: 356,
        pinnedCommandLabels,
      }),
    ).toBe(true);
  });

  it('should hide labels once they would shrink the label identifier', () => {
    expect(
      shouldDisplayRecordListRowPinnedCommandLabels({
        rowWidth: 355,
        pinnedCommandLabels,
      }),
    ).toBe(false);
  });
});
