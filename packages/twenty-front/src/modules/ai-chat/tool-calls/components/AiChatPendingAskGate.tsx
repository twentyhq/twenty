import { styled } from '@linaria/react';
import {
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useState,
} from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';
import { ApprovalCard } from 'twenty-ui/components/feedback';
import { themeCssVariables } from 'twenty-ui/theme';

import { aiChatInputIsEmptyFamilySelector } from '@/ai-chat/states/selectors/aiChatInputIsEmptyFamilySelector';
import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { AiChatApprovalComposerContext } from '@/ai-chat/contexts/AiChatApprovalComposerContext';
import { AI_CHAT_APPROVAL_COMPOSER_BORDER_WIDTH } from '@/ai-chat/constants/AiChatApprovalComposerBorderWidth';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { AiChatApprovalPagerChip } from '@/ai-chat/tool-calls/components/AiChatApprovalPagerChip';
import { AiChatPendingRequestsPager } from '@/ai-chat/tool-calls/components/AiChatPendingRequestsPager';
import { AiChatPendingToolCallRequests } from '@/ai-chat/tool-calls/components/AiChatPendingToolCallRequests';
import { useAiChatApprovalComposer } from '@/ai-chat/tool-calls/hooks/useAiChatApprovalComposer';
import { useAiChatRecordApprovalNavigation } from '@/ai-chat/tool-calls/hooks/useAiChatRecordApprovalNavigation';
import { useAiChatRequestCardNavigation } from '@/ai-chat/tool-calls/hooks/useAiChatRequestCardNavigation';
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
    background: ${themeCssVariables.background.primary};
    border: ${AI_CHAT_APPROVAL_COMPOSER_BORDER_WIDTH} solid
      ${themeCssVariables.border.color.medium};
    border-radius: calc(
      ${themeCssVariables.border.radius.md} + ${themeCssVariables.spacing[1]}
    );
    box-shadow: 0 0 ${themeCssVariables.spacing[5]} 0
      ${themeCssVariables.boxShadow.color};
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
  border-inline-end: ${AI_CHAT_APPROVAL_COMPOSER_BORDER_WIDTH} solid
    ${themeCssVariables.border.color.light};
  border-start-start-radius: inherit;
  box-sizing: border-box;
  corner-shape: inherit;
  display: flex;
  flex-shrink: 0;
  justify-content: center;
  min-inline-size: calc(
    ${themeCssVariables.spacing[10]} - ${AI_CHAT_APPROVAL_COMPOSER_BORDER_WIDTH}
  );
  padding-inline: calc(
    ${themeCssVariables.spacing[2]} - ${AI_CHAT_APPROVAL_COMPOSER_BORDER_WIDTH}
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
  const recordApprovalNavigation = useAiChatRecordApprovalNavigation();
  const requestCardNavigation = useAiChatRequestCardNavigation();
  const { isReviewingRecordApprovals } = recordApprovalNavigation;
  const { currentIndex, cardCount, selectCard } = isReviewingRecordApprovals
    ? recordApprovalNavigation
    : requestCardNavigation;
  const hasPager = cardCount > 1;
  const [isComposerEditing, setIsComposerEditing] = useState(false);
  const isCompact =
    hasApprovalComposer && canCollapse && isInputEmpty && !isComposerEditing;

  const pager = (
    <AiChatPendingRequestsPager
      currentIndex={currentIndex}
      cardCount={cardCount}
      onIndexChange={selectCard}
      isReviewingRecordApprovals={isReviewingRecordApprovals}
      isAnsweringRecordApprovals={
        recordApprovalNavigation.isAnsweringRecordApprovals
      }
      isLastRequestOfQueuedBatch={
        requestCardNavigation.isLastRequestOfQueuedBatch
      }
    />
  );

  const handleMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (
      hasApprovalComposer &&
      canCollapse &&
      isComposerEditing &&
      event.target instanceof Element &&
      event.currentTarget.contains(event.target) &&
      !isDefined(
        event.target.closest(
          doNotTranslate('[contenteditable="true"], input, textarea'),
        ),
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
    const isFocusInPortaledPopup = !event.currentTarget.contains(event.target);

    if (isFocusInPortaledPopup || !isDefined(event.target.closest('button'))) {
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
        <ApprovalCard.HeightLimit maxHeight={APPROVAL_STACK_HEIGHT_LIMIT}>
          <AiChatPendingToolCallRequests
            isReviewingRecordApprovals={isReviewingRecordApprovals}
            recordApprovals={recordApprovalNavigation.recordApprovals}
            requestCards={requestCardNavigation.requestCards}
            currentIndex={currentIndex}
          />
          {hasPager && !isComposerShown && (
            <AiChatApprovalPagerChip>{pager}</AiChatApprovalPagerChip>
          )}
        </ApprovalCard.HeightLimit>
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
            <StyledPagerSlot>{pager}</StyledPagerSlot>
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
