import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { type FocusEvent, useState } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { MarkdownRenderer } from '@/ai-chat/message-content/components/MarkdownRenderer';
import { SettingsFormAiComposer } from '@/settings-form-ai/components/SettingsFormAiComposer';
import { SettingsFormAiEffect } from '@/settings-form-ai/components/SettingsFormAiEffect';
import { SettingsFormAiHeader } from '@/settings-form-ai/components/SettingsFormAiHeader';
import { SettingsFormAiReply } from '@/settings-form-ai/components/SettingsFormAiReply';
import { SETTINGS_FORM_AI_COLLAPSED_WIDTH } from '@/settings-form-ai/constants/SettingsFormAiCollapsedWidth';
import { SETTINGS_FORM_AI_EXPANDED_WIDTH } from '@/settings-form-ai/constants/SettingsFormAiExpandedWidth';
import { SETTINGS_FORM_AI_Z_INDEX } from '@/settings-form-ai/constants/SettingsFormAiZIndex';
import { useSettingsFormAi } from '@/settings-form-ai/hooks/useSettingsFormAi';
import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
import { getSettingsFormAiReplyPreview } from '@/settings-form-ai/utils/getSettingsFormAiReplyPreview';
import { EASE_OUT } from '@/ui/theme/constants/EaseOut';

const StyledAnchor = styled.div`
  bottom: ${themeCssVariables.spacing[8]};
  container-type: inline-size;
  display: flex;
  justify-content: center;
  left: ${themeCssVariables.spacing[6]};
  pointer-events: none;
  position: absolute;
  right: ${themeCssVariables.spacing[6]};
  z-index: ${SETTINGS_FORM_AI_Z_INDEX};
`;

const StyledCard = styled.div<{ isExpanded: boolean }>`
  background:
    linear-gradient(
      ${themeCssVariables.background.transparent.lighter},
      ${themeCssVariables.background.transparent.lighter}
    ),
    ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: calc(${themeCssVariables.spacing[10]} / 2);
  box-shadow: ${themeCssVariables.boxShadow.strong};
  box-sizing: border-box;
  corner-shape: round;
  display: flex;
  flex-direction: column;
  max-width: 100%;
  outline: none;
  overflow: hidden;
  pointer-events: auto;
  transition: width calc(${themeCssVariables.animation.duration.normal} * 1s)
    cubic-bezier(${EASE_OUT.join(', ')});
  width: ${({ isExpanded }) =>
    isExpanded
      ? SETTINGS_FORM_AI_EXPANDED_WIDTH
      : SETTINGS_FORM_AI_COLLAPSED_WIDTH};

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const StyledReveal = styled(motion.div)`
  flex-shrink: 0;
  overflow: hidden;
`;

const StyledConversation = styled.div<{ hasDivider: boolean }>`
  border-bottom: 1px solid
    ${({ hasDivider }) =>
      hasDivider ? themeCssVariables.border.color.medium : 'transparent'};
  transition: border-color
    calc(${themeCssVariables.animation.duration.normal} * 1s);
  width: min(
    calc(${SETTINGS_FORM_AI_EXPANDED_WIDTH} - 2px),
    calc(100cqw - 2px)
  );
`;

type SettingsFormAiPanelProps = {
  integration: SettingsFormAiIntegration;
};

export const SettingsFormAiPanel = ({
  integration,
}: SettingsFormAiPanelProps) => {
  const { reply, isRunning, sendMessage, stop } = useSettingsFormAi();
  const [hasFocusWithin, setHasFocusWithin] = useState(false);
  const [draft, setDraft] = useState('');
  const [isMinimized, setIsMinimized] = useState(false);
  const [runningPrompt, setRunningPrompt] = useState('');
  const [seenReplyRunId, setSeenReplyRunId] = useState<string | null>(null);
  const theme = useTheme();

  const isExpanded =
    !isMinimized &&
    (hasFocusWithin || isNonEmptyString(draft.trim()) || isRunning);

  const isFolded = isExpanded && isRunning;

  if (isExpanded && isDefined(reply) && reply.runId !== seenReplyRunId) {
    setSeenReplyRunId(reply.runId);
  }

  const unseenReplyPreview =
    isDefined(reply) && reply.runId !== seenReplyRunId
      ? getSettingsFormAiReplyPreview(reply)
      : null;

  const shouldShowReply =
    !isRunning &&
    isDefined(reply) &&
    (isNonEmptyString(reply.text) ||
      isNonEmptyArray(reply.fieldUpdates) ||
      isDefined(reply.error) ||
      reply.isStopped);

  const handleFocus = () => {
    MarkdownRenderer.preload();
    setIsMinimized(false);
    setHasFocusWithin(true);
  };

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setHasFocusWithin(false);
    }
  };

  const send = (text: string) => {
    setRunningPrompt(text.trim());
    sendMessage(text);
  };

  const stopRun = () => {
    setDraft(runningPrompt);
    stop();
  };

  const minimize = () => {
    setIsMinimized(true);

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

  return (
    <MotionConfig
      reducedMotion="user"
      transition={{
        duration: theme.animation.duration.normal,
        ease: EASE_OUT,
      }}
    >
      <StyledAnchor>
        <SettingsFormAiEffect integration={integration} />
        <StyledCard
          isExpanded={isExpanded}
          tabIndex={-1}
          onFocus={handleFocus}
          onBlur={handleBlur}
        >
          <AnimatePresence initial={false}>
            {isExpanded && (
              <StyledReveal
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
              >
                <StyledConversation hasDivider={!isFolded}>
                  <SettingsFormAiHeader
                    isRunning={isRunning}
                    onMinimize={minimize}
                    onStop={stopRun}
                  />
                  <AnimatePresence initial={false}>
                    {shouldShowReply && (
                      <StyledReveal
                        key={reply.runId}
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{
                          opacity: 0,
                          height: 0,
                          transition: {
                            opacity: {
                              duration: theme.animation.duration.fast,
                            },
                          },
                        }}
                      >
                        <SettingsFormAiReply reply={reply} />
                      </StyledReveal>
                    )}
                  </AnimatePresence>
                </StyledConversation>
              </StyledReveal>
            )}
          </AnimatePresence>
          <SettingsFormAiComposer
            text={draft}
            isExpanded={isExpanded}
            isRunning={isRunning}
            isFollowUp={shouldShowReply}
            examplePrompt={integration.examplePrompt}
            onTextChange={setDraft}
            isFolded={isFolded}
            unseenReplyPreview={unseenReplyPreview}
            onSend={send}
            onStop={stopRun}
          />
        </StyledCard>
      </StyledAnchor>
    </MotionConfig>
  );
};
