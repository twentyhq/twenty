import { styled } from '@linaria/react';
import {
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useState,
} from 'react';
import { isDefined } from 'twenty-shared/utils';
import { ApprovalCard } from 'twenty-ui/components/feedback';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatComposerHoverEnabledContext } from '@/ai-chat/contexts/AiChatComposerHoverEnabledContext';
import { aiChatInputIsEmptyFamilySelector } from '@/ai-chat/states/selectors/aiChatInputIsEmptyFamilySelector';
import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { AiChatApprovalPagerChip } from '@/ai-chat/tool-calls/components/AiChatApprovalPagerChip';
import { AiChatPendingRequestsPager } from '@/ai-chat/tool-calls/components/AiChatPendingRequestsPager';
import { AiChatPendingToolCallRequests } from '@/ai-chat/tool-calls/components/AiChatPendingToolCallRequests';
import { useAiChatApprovalComposer } from '@/ai-chat/tool-calls/hooks/useAiChatApprovalComposer';
import { useAiChatPendingRequestNavigation } from '@/ai-chat/tool-calls/hooks/useAiChatPendingRequestNavigation';
import { APPROVAL_STACK_HEIGHT_LIMIT } from '@/ai-chat/tool-calls/constants/ApprovalStackHeightLimit';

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

    background: ${themeCssVariables.background.primary};
    border: var(--composer-border-width) solid
      ${themeCssVariables.border.color.medium};
    border-radius: calc(
      ${themeCssVariables.border.radius.md} + ${themeCssVariables.spacing[1]}
    );
    box-shadow: 0 0 ${themeCssVariables.spacing[5]} 0
      ${themeCssVariables.boxShadow.color};
    transition:
      border-radius var(--composer-transition),
      corner-shape var(--composer-transition);
  }

  &[data-compact-composer] {
    border-radius: ${themeCssVariables.spacing[5]};
    corner-shape: round;
  }
`;

const StyledPagerSlot = styled.div`
  align-items: center;
  background-color: ${themeCssVariables.background.secondary};
  border-end-start-radius: inherit;
  border-inline-end: var(--composer-border-width) solid
    ${themeCssVariables.border.color.light};
  border-start-start-radius: inherit;
  box-sizing: border-box;
  corner-shape: inherit;
  display: flex;
  flex-shrink: 0;
  justify-content: center;
  min-inline-size: calc(
    ${themeCssVariables.spacing[10]} - var(--composer-border-width)
  );
  padding-inline: calc(
    ${themeCssVariables.spacing[0.5]} - var(--composer-border-width)
  );
  transition: padding-inline var(--composer-transition);

  [data-compact-composer] & {
    padding-inline: calc(
      ${themeCssVariables.spacing[2]} - var(--composer-border-width)
    );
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
  const navigation = useAiChatPendingRequestNavigation();
  const hasPager = navigation.cardCount > 1;
  const [isComposerEditing, setIsComposerEditing] = useState(false);
  const [isHoverEnabled, setIsHoverEnabled] = useState(true);
  const isCompact =
    hasApprovalComposer && canCollapse && isInputEmpty && !isComposerEditing;

  const handlePagerMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (isComposerEditing) {
      event.preventDefault();
    }
  };

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (
      !(event.relatedTarget instanceof Node) ||
      !event.currentTarget.contains(event.relatedTarget)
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
    <StyledInputStack data-with-composer={hasApprovalComposer || undefined}>
      {hasPendingToolCalls && (
        <div
          data-pending-tool-calls
          style={ApprovalCard.getScrollStyle(APPROVAL_STACK_HEIGHT_LIMIT)}
        >
          <AiChatPendingToolCallRequests navigation={navigation} />
          {hasPager && !isComposerShown && (
            <AiChatApprovalPagerChip>
              <AiChatPendingRequestsPager navigation={navigation} />
            </AiChatApprovalPagerChip>
          )}
        </div>
      )}
      {isComposerShown && (
        <StyledComposer
          data-approval-composer={hasApprovalComposer || undefined}
          data-compact-composer={isCompact || undefined}
          onPointerDownCapture={() => setIsHoverEnabled(!isCompact)}
          onPointerMove={
            isHoverEnabled ? undefined : () => setIsHoverEnabled(true)
          }
          onPointerLeave={
            isHoverEnabled ? undefined : () => setIsHoverEnabled(true)
          }
          onFocus={handleFocus}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
        >
          {hasPager && hasApprovalComposer && (
            <StyledPagerSlot onMouseDown={handlePagerMouseDown}>
              <AiChatPendingRequestsPager
                navigation={navigation}
                orientation={isCompact ? 'horizontal' : 'vertical'}
                isFocusableAtBoundary
              />
            </StyledPagerSlot>
          )}
          <AiChatComposerHoverEnabledContext.Provider value={isHoverEnabled}>
            {children}
          </AiChatComposerHoverEnabledContext.Provider>
        </StyledComposer>
      )}
    </StyledInputStack>
  );
};
