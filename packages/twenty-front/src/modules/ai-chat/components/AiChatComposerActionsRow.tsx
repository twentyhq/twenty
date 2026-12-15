import { styled } from '@linaria/react';
import { type ReactNode, useContext, useState } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiModelTierDropdown } from '@/ai-chat/components/AiModelTierDropdown';
import { AI_CHAT_APPROVAL_COMPOSER_BORDER_WIDTH } from '@/ai-chat/constants/AiChatApprovalComposerBorderWidth';
import { AI_CHAT_APPROVAL_COMPOSER_TRANSITION_TIMING } from '@/ai-chat/constants/AiChatApprovalComposerTransitionTiming';
import { AiChatApprovalComposerContext } from '@/ai-chat/contexts/AiChatApprovalComposerContext';
import { AiChatComposerActionsRowContext } from '@/ai-chat/contexts/AiChatComposerActionsRowContext';
import { aiModelsState } from '@/client-config/states/aiModelsState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const StyledActionsRow = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  width: 100%;

  &[data-approval-composer] {
    bottom: ${themeCssVariables.spacing[2]};
    inset-inline: ${themeCssVariables.spacing[2]};
    position: absolute;
    transition:
      bottom ${AI_CHAT_APPROVAL_COMPOSER_TRANSITION_TIMING},
      inset-inline ${AI_CHAT_APPROVAL_COMPOSER_TRANSITION_TIMING};
    width: auto;

    @media (prefers-reduced-motion: reduce) {
      transition: none;
    }
  }

  &[data-compact-composer] {
    bottom: calc(
      ${themeCssVariables.spacing[2]} -
        ${AI_CHAT_APPROVAL_COMPOSER_BORDER_WIDTH}
    );
    inset-inline: calc(
      ${themeCssVariables.spacing[2]} -
        ${AI_CHAT_APPROVAL_COMPOSER_BORDER_WIDTH}
    );
    pointer-events: none;
  }
`;

const StyledCollapsibleActions = styled.div`
  align-items: center;
  display: flex;

  &[data-approval-composer] {
    transition:
      opacity ${AI_CHAT_APPROVAL_COMPOSER_TRANSITION_TIMING},
      visibility ${AI_CHAT_APPROVAL_COMPOSER_TRANSITION_TIMING};

    @media (prefers-reduced-motion: reduce) {
      transition: none;
    }
  }

  &[data-compact-composer] {
    opacity: 0;
    visibility: hidden;
  }
`;

const StyledLeftActions = styled(StyledCollapsibleActions)`
  flex: 1;
  gap: ${themeCssVariables.spacing['0.5']};
  min-width: 0;
`;

const StyledSendSlot = styled.div`
  display: flex;
  pointer-events: auto;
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
  const { hasApprovalComposer, isCompact } = useContext(
    AiChatApprovalComposerContext,
  );
  const [actionsRowElement, setActionsRowElement] =
    useState<HTMLDivElement | null>(null);

  return (
    <StyledActionsRow
      ref={setActionsRowElement}
      data-approval-composer={hasApprovalComposer || undefined}
      data-compact-composer={isCompact || undefined}
    >
      <StyledLeftActions
        data-approval-composer={hasApprovalComposer || undefined}
        data-compact-composer={isCompact || undefined}
      >
        <AiChatComposerActionsRowContext.Provider value={actionsRowElement}>
          {leftActions}
        </AiChatComposerActionsRowContext.Provider>
      </StyledLeftActions>
      {!isModelPickerHidden && (
        <StyledCollapsibleActions
          data-approval-composer={hasApprovalComposer || undefined}
          data-compact-composer={isCompact || undefined}
        >
          <AiModelTierDropdown
            dropdownId={modelTierDropdownId}
            disabled={aiModels.length === 0}
          />
        </StyledCollapsibleActions>
      )}
      <StyledSendSlot>{sendButton}</StyledSendSlot>
    </StyledActionsRow>
  );
};
