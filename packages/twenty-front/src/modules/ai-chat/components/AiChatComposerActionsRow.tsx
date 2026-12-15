import { styled } from '@linaria/react';
import { type ReactNode, useContext, useState } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiModelTierDropdown } from '@/ai-chat/components/AiModelTierDropdown';
import { AiChatApprovalComposerContext } from '@/ai-chat/contexts/AiChatApprovalComposerContext';
import { AiChatComposerActionsRowContext } from '@/ai-chat/contexts/AiChatComposerActionsRowContext';
import { aiModelsState } from '@/client-config/states/aiModelsState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const StyledActionsRow = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  width: 100%;

  &[data-compact-composer] {
    flex-shrink: 0;
    width: auto;
  }
`;

const StyledCollapsibleActions = styled.div`
  align-items: center;
  display: flex;

  &[data-compact-composer] {
    display: none;
  }
`;

const StyledLeftActions = styled(StyledCollapsibleActions)`
  flex: 1;
  gap: ${themeCssVariables.spacing['0.5']};
  min-width: 0;
`;

type AiChatComposerActionsRowProps = {
  leftActions?: ReactNode;
  modelTierDropdownId: string;
  sendButton: ReactNode;
  isModelPickerHidden?: boolean;
};

export const AiChatComposerActionsRow = ({
  leftActions,
  modelTierDropdownId,
  sendButton,
  isModelPickerHidden = false,
}: AiChatComposerActionsRowProps) => {
  const aiModels = useAtomStateValue(aiModelsState);
  const { isCompact } = useContext(AiChatApprovalComposerContext);
  const [actionsRowElement, setActionsRowElement] =
    useState<HTMLDivElement | null>(null);

  return (
    <StyledActionsRow
      ref={setActionsRowElement}
      data-compact-composer={isCompact || undefined}
    >
      <StyledLeftActions data-compact-composer={isCompact || undefined}>
        <AiChatComposerActionsRowContext.Provider value={actionsRowElement}>
          {leftActions}
        </AiChatComposerActionsRowContext.Provider>
      </StyledLeftActions>
      {!isModelPickerHidden && (
        <StyledCollapsibleActions
          data-compact-composer={isCompact || undefined}
        >
          <AiModelTierDropdown
            dropdownId={modelTierDropdownId}
            disabled={aiModels.length === 0}
          />
        </StyledCollapsibleActions>
      )}
      {sendButton}
    </StyledActionsRow>
  );
};
