import { isDefined } from 'twenty-shared/utils';

import { AiChatApprovalInlinePreviousValue } from '@/ai-chat/tool-calls/components/AiChatApprovalInlinePreviousValue';
import { AiChatApprovalPreviousValuePopover } from '@/ai-chat/tool-calls/components/AiChatApprovalPreviousValuePopover';
import { type AiChatApprovalReviewCell } from '@/ai-chat/tool-calls/types/AiChatApprovalReviewCell';

type AiChatApprovalRecordReviewCellValueProps = {
  cell: Pick<
    AiChatApprovalReviewCell,
    'value' | 'previousValue' | 'isChanged' | 'isPreviousValueEmpty'
  >;
};

export const AiChatApprovalRecordReviewCellValue = ({
  cell: {
    value,
    previousValue,
    isChanged = false,
    isPreviousValueEmpty = false,
  },
}: AiChatApprovalRecordReviewCellValueProps) => {
  if (!isChanged || !isDefined(previousValue)) {
    return value;
  }

  return (
    <AiChatApprovalPreviousValuePopover
      previousValue={previousValue}
      isPreviousValueEmpty={isPreviousValueEmpty}
      fullValue={value}
      isFillingContainer
    >
      {!isPreviousValueEmpty && (
        <AiChatApprovalInlinePreviousValue>
          {previousValue}
        </AiChatApprovalInlinePreviousValue>
      )}
      {value}
    </AiChatApprovalPreviousValuePopover>
  );
};
