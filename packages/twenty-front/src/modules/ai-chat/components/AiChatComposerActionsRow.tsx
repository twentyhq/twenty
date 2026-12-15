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

  &[data-approval-composer] {
    bottom: ${themeCssVariables.spacing[2]};
    inset-inline: ${themeCssVariables.spacing[2]};
    position: absolute;
    transition:
      bottom var(--composer-transition),
      inset-inline var(--composer-transition);
    width: auto;

    > :not(:last-child) {
      transition:
        opacity var(--composer-transition),
        visibility var(--composer-transition);
    }
  }

  &[data-compact-composer] {
    bottom: calc(
      ${themeCssVariables.spacing[2]} - var(--composer-border-width)
    );
    inset-inline: calc(
      ${themeCssVariables.spacing[2]} - var(--composer-border-width)
    );
    pointer-events: none;

    > :last-child {
      pointer-events: auto;
    }

    > :not(:last-child) {
      opacity: 0;
      visibility: hidden;
    }
  }
`;

const StyledLeftActions = styled.div`
  align-items: center;
  display: flex;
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
      <StyledLeftActions>
        <AiChatComposerActionsRowContext.Provider value={actionsRowElement}>
          {leftActions}
        </AiChatComposerActionsRowContext.Provider>
      </StyledLeftActions>
      {!isModelPickerHidden && (
        <AiModelTierDropdown
          dropdownId={modelTierDropdownId}
          disabled={aiModels.length === 0}
        />
      )}
      {sendButton}
    </StyledActionsRow>
  );
};
