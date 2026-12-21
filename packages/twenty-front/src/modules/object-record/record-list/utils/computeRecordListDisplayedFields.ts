import { RECORD_LIST_ROW_FIELD_MAX_WIDTH } from '@/object-record/record-list/constants/RecordListRowFieldMaxWidth';
import { RECORD_LIST_ROW_FIELD_MIN_WIDTH } from '@/object-record/record-list/constants/RecordListRowFieldMinWidth';
import { RECORD_LIST_ROW_LABEL_IDENTIFIER_WIDTH } from '@/object-record/record-list/constants/RecordListRowLabelIdentifierWidth';
import { RECORD_LIST_ROW_LAYOUT } from '@/object-record/record-list/constants/RecordListRowLayout';
import { RECORD_LIST_ROW_OVERFLOW_CHIP_SLOT_WIDTH } from '@/object-record/record-list/constants/RecordListRowOverflowChipSlotWidth';
import { type RecordListDisplayedFields } from '@/object-record/record-list/types/RecordListDisplayedFields';

const FIELD_GAP_WIDTH = 12;

// Takes the row's rendered width, not the container's: an oversized field is cut, not ellipsised.
export const computeRecordListDisplayedFields = ({
  rowWidth,
  populatedFieldCount,
  hasPinnedField = false,
  trailingColumnWidth,
  isCompact,
}: {
  rowWidth: number;
  populatedFieldCount: number;
  hasPinnedField?: boolean;
  trailingColumnWidth?: number;
  isCompact: boolean;
}): RecordListDisplayedFields => {
  const { horizontalPadding, columnGap, avatarColumnWidth } = isCompact
    ? RECORD_LIST_ROW_LAYOUT.compact
    : RECORD_LIST_ROW_LAYOUT.twoLine;

  const pinnedFieldWidth = hasPinnedField ? RECORD_LIST_ROW_FIELD_MAX_WIDTH : 0;
  const trailingWidth = isCompact
    ? pinnedFieldWidth
    : (trailingColumnWidth ?? pinnedFieldWidth);
  const widthReservedForTrailingColumn =
    trailingWidth > 0 ? trailingWidth + columnGap : 0;

  const leadingWidth = isCompact
    ? RECORD_LIST_ROW_LABEL_IDENTIFIER_WIDTH
    : avatarColumnWidth;

  const widthAvailableWithoutOverflowChip =
    rowWidth -
    horizontalPadding -
    leadingWidth -
    columnGap -
    widthReservedForTrailingColumn;

  const widthNeededToDisplayAllFields =
    populatedFieldCount * RECORD_LIST_ROW_FIELD_MIN_WIDTH +
    Math.max(populatedFieldCount - 1, 0) * FIELD_GAP_WIDTH;

  const shouldShowOverflowChip =
    widthNeededToDisplayAllFields > widthAvailableWithoutOverflowChip;

  const widthAvailableForFields =
    widthAvailableWithoutOverflowChip -
    (shouldShowOverflowChip ? RECORD_LIST_ROW_OVERFLOW_CHIP_SLOT_WIDTH : 0);

  const displayedFieldCount = shouldShowOverflowChip
    ? Math.max(
        0,
        Math.floor(
          widthAvailableForFields /
            (RECORD_LIST_ROW_FIELD_MIN_WIDTH + FIELD_GAP_WIDTH),
        ),
      )
    : populatedFieldCount;

  if (displayedFieldCount === 0) {
    return {
      displayedFieldCount,
      displayedFieldMaxWidth: RECORD_LIST_ROW_FIELD_MAX_WIDTH,
    };
  }

  const gapCount = shouldShowOverflowChip
    ? displayedFieldCount
    : displayedFieldCount - 1;

  const displayedFieldMaxWidth = Math.min(
    RECORD_LIST_ROW_FIELD_MAX_WIDTH,
    Math.floor(
      (widthAvailableForFields - gapCount * FIELD_GAP_WIDTH) /
        displayedFieldCount,
    ),
  );

  return { displayedFieldCount, displayedFieldMaxWidth };
};
