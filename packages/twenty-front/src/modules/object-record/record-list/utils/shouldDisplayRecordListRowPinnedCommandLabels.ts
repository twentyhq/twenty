import { RECORD_LIST_ROW_LABEL_IDENTIFIER_WIDTH } from '@/object-record/record-list/constants/RecordListRowLabelIdentifierWidth';
import { RECORD_LIST_ROW_LAYOUT } from '@/object-record/record-list/constants/RecordListRowLayout';

const COMMAND_BUTTON_GAP_WIDTH = 4;
const COMMAND_BUTTON_WIDTH_WITHOUT_LABEL = 41;
const COMMAND_BUTTON_LABEL_CHARACTER_WIDTH = 7;

export const shouldDisplayRecordListRowPinnedCommandLabels = ({
  rowWidth,
  pinnedCommandLabels,
  isCompact,
}: {
  rowWidth: number;
  pinnedCommandLabels: string[];
  isCompact: boolean;
}): boolean => {
  const widthNeededToDisplayLabelledCommands =
    pinnedCommandLabels.reduce(
      (totalWidth, pinnedCommandLabel) =>
        totalWidth +
        COMMAND_BUTTON_WIDTH_WITHOUT_LABEL +
        pinnedCommandLabel.length * COMMAND_BUTTON_LABEL_CHARACTER_WIDTH,
      0,
    ) +
    Math.max(pinnedCommandLabels.length - 1, 0) * COMMAND_BUTTON_GAP_WIDTH;

  const { horizontalPadding, columnGap, avatarColumnWidth } = isCompact
    ? RECORD_LIST_ROW_LAYOUT.compact
    : RECORD_LIST_ROW_LAYOUT.twoLine;
  const widthAvailableBesideLabelIdentifier =
    rowWidth -
    horizontalPadding -
    RECORD_LIST_ROW_LABEL_IDENTIFIER_WIDTH -
    columnGap -
    (isCompact ? 0 : avatarColumnWidth + columnGap);

  return (
    widthNeededToDisplayLabelledCommands <= widthAvailableBesideLabelIdentifier
  );
};
