import { CommandMenuContext } from '@/command-menu-item/contexts/CommandMenuContext';
import { recordIndexIsCompactComponentState } from '@/object-record/record-index/states/recordIndexIsCompactComponentState';
import { RecordListRowPinnedCommandButton } from '@/object-record/record-list/components/RecordListRowPinnedCommandButton';
import { recordListRowWidthComponentState } from '@/object-record/record-list/states/recordListRowWidthComponentState';
import { getRecordListRowPinnedCommandMenuItems } from '@/object-record/record-list/utils/getRecordListRowPinnedCommandMenuItems';
import { shouldDisplayRecordListRowPinnedCommandLabels } from '@/object-record/record-list/utils/shouldDisplayRecordListRowPinnedCommandLabels';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { styled } from '@linaria/react';
import { useContext } from 'react';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: row-reverse;
  flex-shrink: 0;
  gap: ${themeCssVariables.spacing[1]};
`;

type RecordListRowPinnedCommandButtonsProps = {
  recordId: string;
};

export const RecordListRowPinnedCommandButtons = ({
  recordId,
}: RecordListRowPinnedCommandButtonsProps) => {
  const { commandMenuItems, commandMenuContextApi } =
    useContext(CommandMenuContext);

  const recordListRowWidth = useAtomComponentStateValue(
    recordListRowWidthComponentState,
  );
  const recordIndexIsCompact = useAtomComponentStateValue(
    recordIndexIsCompactComponentState,
  );

  const isRowTheOnlyTargetedRecord =
    commandMenuContextApi.selectedRecords.length === 1 &&
    commandMenuContextApi.selectedRecords[0].id === recordId;

  if (!isRowTheOnlyTargetedRecord) {
    return null;
  }

  const pinnedCommandMenuItems =
    getRecordListRowPinnedCommandMenuItems(commandMenuItems);

  if (!isNonEmptyArray(pinnedCommandMenuItems)) {
    return null;
  }

  const isLabelDisplayed = shouldDisplayRecordListRowPinnedCommandLabels({
    rowWidth: recordListRowWidth,
    isCompact: recordIndexIsCompact,
    isInSplitView: commandMenuContextApi.isInSplitView,
    pinnedCommandLabels: pinnedCommandMenuItems.map(
      (pinnedCommandMenuItem) =>
        pinnedCommandMenuItem.shortLabel ?? pinnedCommandMenuItem.label,
    ),
  });

  return (
    <StyledContainer
      className="record-list-row-pinned-commands"
      onClick={(event) => event.stopPropagation()}
    >
      {pinnedCommandMenuItems.map((pinnedCommandMenuItem) => (
        <RecordListRowPinnedCommandButton
          key={pinnedCommandMenuItem.id}
          commandMenuItem={pinnedCommandMenuItem}
          isLabelDisplayed={isLabelDisplayed}
        />
      ))}
    </StyledContainer>
  );
};
