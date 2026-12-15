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

import { aiChatInputIsEmptyFamilySelector } from '@/ai-chat/states/selectors/aiChatInputIsEmptyFamilySelector';
import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { AiChatApprovalComposerContext } from '@/ai-chat/contexts/AiChatApprovalComposerContext';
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
    ${themeCssVariables.spacing[2]} - var(--composer-border-width)
  );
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
  const isCompact =
    hasApprovalComposer && canCollapse && isInputEmpty && !isComposerEditing;

  // Safari focuses nothing when a button is pressed, so the editor would blur to nowhere and collapse the composer before the click lands.
  const handleMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (
      isComposerEditing &&
      event.target instanceof Element &&
      event.currentTarget.contains(event.target) &&
      !isDefined(
        event.target.closest('[contenteditable="true"], input, textarea'),
      )
    ) {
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
          onFocus={handleFocus}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          onMouseDown={handleMouseDown}
        >
          {hasPager && hasApprovalComposer && (
            <StyledPagerSlot>
              <AiChatPendingRequestsPager navigation={navigation} />
            </StyledPagerSlot>
          )}
          <AiChatApprovalComposerContext.Provider
            value={{ hasApprovalComposer, isCompact }}
          >
            {children}
          </AiChatApprovalComposerContext.Provider>
        </StyledComposer>
      )}
    </StyledInputStack>
  );
};
