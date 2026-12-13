import { styled } from '@linaria/react';
import {
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useState,
} from 'react';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

import { aiChatInputIsEmptyFamilySelector } from '@/ai-chat/states/selectors/aiChatInputIsEmptyFamilySelector';
import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { AiChatPendingToolCallRequests } from '@/ai-chat/tool-calls/components/AiChatPendingToolCallRequests';
import { AiChatApprovalPagerContext } from '@/ai-chat/tool-calls/contexts/AiChatApprovalPagerContext';
import { useAiChatApprovalComposer } from '@/ai-chat/tool-calls/hooks/useAiChatApprovalComposer';

const StyledInputStack = styled.div`
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: 100%;

  &[data-with-composer] {
    gap: ${themeCssVariables.spacing[3]};
    padding-inline: ${themeCssVariables.spacing[2]};
  }
`;

const StyledComposer = styled.div`
  display: flex;
  min-width: 0;
  position: relative;

  &[data-approval-composer] {
    --composer-border-width: 1px;
    --composer-transition: calc(
        ${themeCssVariables.animation.duration.fast} * 1s
      )
      ease-in-out;

    @media (prefers-reduced-motion: reduce) {
      --composer-transition: 0s;
    }

    gap: ${themeCssVariables.spacing[2]};
  }
`;

const StyledPagerSlot = styled.div`
  align-items: center;
  background: ${themeCssVariables.background.secondary};
  border: var(--composer-border-width) solid
    ${themeCssVariables.border.color.medium};
  border-radius: calc(
    ${themeCssVariables.border.radius.md} + ${themeCssVariables.spacing[1]}
  );
  box-shadow: 0 0 ${themeCssVariables.spacing[5]} 0
    ${themeCssVariables.boxShadow.color};
  display: flex;
  flex-shrink: 0;
  justify-content: center;
  padding-inline: calc(
    ${themeCssVariables.spacing[2]} - var(--composer-border-width)
  );
  transition:
    border-radius var(--composer-transition),
    corner-shape var(--composer-transition);

  [data-compact-composer] & {
    border-radius: ${themeCssVariables.spacing[5]};
    corner-shape: round;
  }

  &:empty {
    display: none;
  }
`;

type AiChatPendingAskGateProps = {
  children: ReactNode;
  canCollapse?: boolean;
};

export const AiChatPendingAskGate = ({
  children,
  canCollapse = true,
}: AiChatPendingAskGateProps) => {
  const { threadId } = useAiChatInstanceOrThrow();
  const isInputEmpty = useAtomFamilySelectorValue(
    aiChatInputIsEmptyFamilySelector,
    threadId,
  );
  const { hasPendingToolCalls, isComposerShown, hasApprovalComposer } =
    useAiChatApprovalComposer();
  const [pagerContainer, setPagerContainer] = useState<HTMLDivElement | null>(
    null,
  );
  const [isComposerEditing, setIsComposerEditing] = useState(false);
  const isCompact =
    hasApprovalComposer && canCollapse && isInputEmpty && !isComposerEditing;

  const handleMouseDownCapture = (event: MouseEvent<HTMLDivElement>) => {
    if (
      isComposerEditing &&
      event.target instanceof Node &&
      pagerContainer?.contains(event.target)
    ) {
      event.preventDefault();
    }
  };

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (
      !(event.relatedTarget instanceof Node) ||
      !pagerContainer?.parentElement?.contains(event.relatedTarget)
    ) {
      setIsComposerEditing(false);
    }
  };

  const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
    if (!isDefined(event.target.closest('button'))) {
      setIsComposerEditing(true);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (
      hasApprovalComposer &&
      canCollapse &&
      event.key === 'Escape' &&
      event.target instanceof HTMLElement &&
      (!event.defaultPrevented || event.target.isContentEditable)
    ) {
      event.stopPropagation();
      event.target.blur();
    }
  };

  return (
    <StyledInputStack
      data-with-composer={hasApprovalComposer || undefined}
      onMouseDownCapture={handleMouseDownCapture}
      onBlur={handleBlur}
    >
      {hasPendingToolCalls && (
        <div data-pending-tool-calls>
          <AiChatApprovalPagerContext.Provider
            value={
              hasApprovalComposer && isDefined(pagerContainer)
                ? { container: pagerContainer, isCompact }
                : null
            }
          >
            <AiChatPendingToolCallRequests />
          </AiChatApprovalPagerContext.Provider>
        </div>
      )}
      {isComposerShown && (
        <StyledComposer
          data-approval-composer={hasApprovalComposer || undefined}
          data-compact-composer={isCompact || undefined}
          onFocus={handleFocus}
          onKeyDown={handleKeyDown}
        >
          <StyledPagerSlot ref={setPagerContainer} />
          {children}
        </StyledComposer>
      )}
    </StyledInputStack>
  );
};
