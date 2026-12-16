import { styled } from '@linaria/react';
import { type RefObject } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

import { EMAIL_RECIPIENT_DND_TYPE } from '@/activities/emails/recipients/constants/EmailRecipientDndType';
import { EmailRecipientsFieldChip } from '@/activities/emails/recipients/components/EmailRecipientsFieldChip';
import { type EmailRecipientResolution } from '@/activities/emails/recipients/hooks/useEmailRecipientsResolution';
import { type EmailRecipientDragData } from '@/activities/emails/recipients/types/EmailRecipientDragData';
import { type EmailRecipient } from '@/activities/emails/recipients/types/EmailRecipient';
import { type EmailRecipientsFieldId } from '@/activities/emails/recipients/types/EmailRecipientsFieldId';
import { DragDropItemSortableCell } from '@/ui/utilities/drag-and-drop/components/DragDropItemSortableCell';

import { type EmailRecipientChipDropEdge } from '@/activities/emails/recipients/types/EmailRecipientChipDropEdge';

const DROP_INDICATOR_WIDTH = '2px';
// Centers the bar in the 4px chip gap: half the gap plus half the bar.
const DROP_INDICATOR_OFFSET = '-3px';

// Absolute so showing the bar never reflows the wrapping chip row mid-drag.
const StyledChipDropZone = styled.div`
  position: relative;

  &::before,
  &::after {
    background-color: ${themeCssVariables.accent.accent9};
    border-radius: ${themeCssVariables.border.radius.pill};
    bottom: 0;
    content: '';
    corner-shape: round;
    opacity: 0;
    position: absolute;
    top: 0;
    transition: opacity 120ms ease-out;
    width: ${DROP_INDICATOR_WIDTH};
  }

  &::before {
    left: ${DROP_INDICATOR_OFFSET};
  }

  &::after {
    right: ${DROP_INDICATOR_OFFSET};
  }

  &[data-drop-edge='before']::before,
  &[data-drop-edge='after']::after {
    opacity: 1;
  }
`;

type EmailRecipientsFieldChipCellProps = {
  chipIndex: number;
  dropdownId: string;
  inputRef: RefObject<HTMLInputElement | null>;
  dropEdge: EmailRecipientChipDropEdge;
  fieldId: EmailRecipientsFieldId;
  isFlashing: boolean;
  isInvalid: boolean;
  onEdit: () => void;
  onRemove: () => void;
  recipient: EmailRecipient;
  resolution: EmailRecipientResolution | undefined;
  selectedIndices: number[];
  sortableId: string;
};

export const EmailRecipientsFieldChipCell = ({
  chipIndex,
  dropdownId,
  inputRef,
  dropEdge,
  fieldId,
  isFlashing,
  isInvalid,
  onEdit,
  onRemove,
  recipient,
  resolution,
  selectedIndices,
  sortableId,
}: EmailRecipientsFieldChipCellProps) => {
  const dragData: EmailRecipientDragData = {
    fieldId,
    index: chipIndex,
    selectedIndices,
  };

  return (
    <DragDropItemSortableCell
      accept={EMAIL_RECIPIENT_DND_TYPE}
      data={dragData}
      group={fieldId}
      id={sortableId}
      index={chipIndex}
      orientation="vertical"
      type={EMAIL_RECIPIENT_DND_TYPE}
    >
      <StyledChipDropZone
        data-drop-edge={dropEdge ?? undefined}
        // Keeps focus in the input so chip keyboard navigation survives a click.
        onMouseDown={(event) => event.preventDefault()}
      >
        <EmailRecipientsFieldChip
          dropdownId={dropdownId}
          inputRef={inputRef}
          recipient={recipient}
          resolution={resolution}
          isInvalid={isInvalid}
          isFlashing={isFlashing}
          onEdit={onEdit}
          onRemove={onRemove}
        />
      </StyledChipDropZone>
    </DragDropItemSortableCell>
  );
};
