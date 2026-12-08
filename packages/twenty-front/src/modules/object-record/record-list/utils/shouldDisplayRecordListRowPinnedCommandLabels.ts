import { RECORD_LIST_ROW_LABEL_IDENTIFIER_WIDTH } from '@/object-record/record-list/constants/RecordListRowLabelIdentifierWidth';

const ROW_HORIZONTAL_PADDING_WIDTH = 12;
const ROW_ITEM_GAP_WIDTH = 12;
const COMMAND_BUTTON_GAP_WIDTH = 4;
const COMMAND_BUTTON_WIDTH_WITHOUT_LABEL = 41;
const COMMAND_BUTTON_LABEL_CHARACTER_WIDTH = 7;

export const shouldDisplayRecordListRowPinnedCommandLabels = ({
  rowWidth,
  pinnedCommandLabels,
}: {
  rowWidth: number;
  pinnedCommandLabels: string[];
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

  const widthAvailableBesideLabelIdentifier =
    rowWidth -
    ROW_HORIZONTAL_PADDING_WIDTH -
    RECORD_LIST_ROW_LABEL_IDENTIFIER_WIDTH -
    ROW_ITEM_GAP_WIDTH;

  return (
    widthNeededToDisplayLabelledCommands <= widthAvailableBesideLabelIdentifier
  );
};
