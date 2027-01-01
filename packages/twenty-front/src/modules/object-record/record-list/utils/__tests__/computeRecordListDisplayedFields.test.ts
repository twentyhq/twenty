import { RECORD_LIST_ROW_FIELD_MAX_WIDTH } from '@/object-record/record-list/constants/RecordListRowFieldMaxWidth';
import { RECORD_LIST_ROW_FIELD_MIN_WIDTH } from '@/object-record/record-list/constants/RecordListRowFieldMinWidth';
import { RECORD_LIST_ROW_OVERFLOW_CHIP_SLOT_WIDTH } from '@/object-record/record-list/constants/RecordListRowOverflowChipSlotWidth';
import { computeRecordListDisplayedFields } from '@/object-record/record-list/utils/computeRecordListDisplayedFields';

describe('computeRecordListDisplayedFields', () => {
  it('shows every field while they can fit at their minimum width', () => {
    expect(
      computeRecordListDisplayedFields({
        rowWidth: 524,
        populatedFieldCount: 3,
        isCompact: true,
      }),
    ).toEqual({
      displayedFieldCount: 3,
      displayedFieldMaxWidth: 100,
    });
  });

  it('uses an overflow chip only after every field can no longer fit', () => {
    expect(
      computeRecordListDisplayedFields({
        rowWidth: 523,
        populatedFieldCount: 4,
        isCompact: true,
      }),
    ).toEqual({
      displayedFieldCount: 3,
      displayedFieldMaxWidth: 82,
    });
  });

  it('reserves room for the pinned field before fitting fields', () => {
    expect(
      computeRecordListDisplayedFields({
        rowWidth: 524,
        populatedFieldCount: 3,
        hasPinnedField: true,
        isCompact: true,
      }),
    ).toEqual({
      displayedFieldCount: 1,
      displayedFieldMaxWidth: 104,
    });
  });

  it('returns no field when not even a minimum-width field fits', () => {
    expect(
      computeRecordListDisplayedFields({
        rowWidth: 331,
        populatedFieldCount: 7,
        isCompact: true,
      }).displayedFieldCount,
    ).toBe(0);
  });

  it('does not cap the number of fields that fit', () => {
    expect(
      computeRecordListDisplayedFields({
        rowWidth: 10_000,
        populatedFieldCount: 58,
        isCompact: true,
      }).displayedFieldCount,
    ).toBe(58);
  });

  it('gives fields their full width when the row can afford it', () => {
    expect(
      computeRecordListDisplayedFields({
        rowWidth: 408,
        populatedFieldCount: 1,
        isCompact: true,
      }).displayedFieldMaxWidth,
    ).toBe(156);
  });

  it('narrows fields to fill the available row width', () => {
    expect(
      computeRecordListDisplayedFields({
        rowWidth: 342,
        populatedFieldCount: 2,
        isCompact: true,
      }).displayedFieldMaxWidth,
    ).toBe(90);
  });

  it('reserves the avatar column and lets fields share the second line', () => {
    expect(
      computeRecordListDisplayedFields({
        rowWidth: 335,
        populatedFieldCount: 3,
        isCompact: false,
      }),
    ).toEqual({
      displayedFieldCount: 2,
    });
  });

  it('keeps the message preview beside the sender when a short date leaves enough room', () => {
    expect(
      computeRecordListDisplayedFields({
        rowWidth: 400,
        populatedFieldCount: 2,
        hasPinnedField: true,
        secondLineWidth: 248,
        isCompact: false,
      }).displayedFieldCount,
    ).toBe(2);
  });

  const COMPACT_ROW_PADDING_AND_TITLE_WIDTH = 200;
  const TWO_LINE_ROW_PADDING_AND_AVATAR_WIDTH = 72;
  const TWO_LINE_COLUMN_GAP_WIDTH = 16;
  const FIELD_GAP_WIDTH = 12;

  const computeRowContentWidth = ({
    rowWidth,
    populatedFieldCount,
    hasPinnedField,
    isCompact,
  }: {
    rowWidth: number;
    populatedFieldCount: number;
    hasPinnedField: boolean;
    isCompact: boolean;
  }) => {
    const { displayedFieldCount, displayedFieldMaxWidth } =
      computeRecordListDisplayedFields({
        rowWidth,
        populatedFieldCount,
        hasPinnedField,
        isCompact,
      });

    const hiddenFieldCount = populatedFieldCount - displayedFieldCount;
    const displayedFieldsGapWidth =
      Math.max(displayedFieldCount - 1, 0) * FIELD_GAP_WIDTH;
    const overflowChipGap = displayedFieldCount > 0 ? FIELD_GAP_WIDTH : 0;
    const overflowChipWidth =
      hiddenFieldCount > 0
        ? RECORD_LIST_ROW_OVERFLOW_CHIP_SLOT_WIDTH + overflowChipGap
        : 0;
    const pinnedFieldGap = isCompact
      ? FIELD_GAP_WIDTH
      : TWO_LINE_COLUMN_GAP_WIDTH;
    const pinnedFieldWidth = hasPinnedField
      ? RECORD_LIST_ROW_FIELD_MAX_WIDTH + pinnedFieldGap
      : 0;
    const leadingWidth = isCompact
      ? COMPACT_ROW_PADDING_AND_TITLE_WIDTH
      : TWO_LINE_ROW_PADDING_AND_AVATAR_WIDTH;

    return (
      leadingWidth +
      displayedFieldCount *
        (displayedFieldMaxWidth ?? RECORD_LIST_ROW_FIELD_MIN_WIDTH) +
      displayedFieldsGapWidth +
      overflowChipWidth +
      pinnedFieldWidth
    );
  };

  describe.each([true, false])('with isCompact %s', (isCompact) => {
    it.each([240, 280, 331, 332, 342, 407, 408, 523, 524, 900, 1200])(
      'never promises a %ipx row more width than it has',
      (rowWidth) => {
        for (const populatedFieldCount of [0, 1, 2, 3, 7, 20]) {
          expect(
            computeRowContentWidth({
              rowWidth,
              populatedFieldCount,
              hasPinnedField: false,
              isCompact,
            }),
          ).toBeLessThanOrEqual(rowWidth);
        }
      },
    );

    it.each([408, 424, 499, 500, 523, 524, 900, 1200])(
      'never promises a %ipx row with a pinned field more width than it has',
      (rowWidth) => {
        for (const populatedFieldCount of [0, 1, 2, 3, 7, 20]) {
          expect(
            computeRowContentWidth({
              rowWidth,
              populatedFieldCount,
              hasPinnedField: true,
              isCompact,
            }),
          ).toBeLessThanOrEqual(rowWidth);
        }
      },
    );
  });
});
