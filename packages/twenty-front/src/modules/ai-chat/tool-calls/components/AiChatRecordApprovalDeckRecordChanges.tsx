import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatToolCallApprovalRecordChanges } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalRecordChanges';
import { aiChatToolCallEditedArgumentsFamilyState } from '@/ai-chat/tool-calls/states/aiChatToolCallEditedArgumentsFamilyState';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';

const StyledRecordChanges = styled.div`
  padding: ${themeCssVariables.spacing[1]};
`;

type AiChatRecordApprovalDeckRecordChangesProps = {
  toolCallId: string;
  objectNameSingular: string;
  proposedArguments: Record<string, unknown>;
  currentValues?: Record<string, unknown>;
  readonly: boolean;
};

export const AiChatRecordApprovalDeckRecordChanges = ({
  toolCallId,
  objectNameSingular,
  proposedArguments,
  currentValues,
  readonly,
}: AiChatRecordApprovalDeckRecordChangesProps) => {
  const [aiChatToolCallEditedArguments, setAiChatToolCallEditedArguments] =
    useAtomFamilyState(aiChatToolCallEditedArgumentsFamilyState, {
      toolCallId,
    });
  const values = aiChatToolCallEditedArguments ?? proposedArguments;

  return (
    <StyledRecordChanges>
      <AiChatToolCallApprovalRecordChanges
        toolCallId={toolCallId}
        objectNameSingular={objectNameSingular}
        values={values}
        currentValues={currentValues}
        readonly={readonly}
        onChange={(fieldName, value) =>
          setAiChatToolCallEditedArguments({ ...values, [fieldName]: value })
        }
      />
    </StyledRecordChanges>
  );
};
