import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useState } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';
import { MarkdownRenderer } from '@/ai-chat/message-content/components/MarkdownRenderer';
import { SettingsFormAiComposer } from '@/settings-form-ai/components/SettingsFormAiComposer';
import { SettingsFormAiEffect } from '@/settings-form-ai/components/SettingsFormAiEffect';
import { SettingsFormAiHeader } from '@/settings-form-ai/components/SettingsFormAiHeader';
import { SettingsFormAiIntroBubble } from '@/settings-form-ai/components/SettingsFormAiIntroBubble';
import { SettingsFormAiLauncher } from '@/settings-form-ai/components/SettingsFormAiLauncher';
import { SettingsFormAiReply } from '@/settings-form-ai/components/SettingsFormAiReply';
import { SETTINGS_FORM_AI_EXPANDED_WIDTH } from '@/settings-form-ai/constants/SettingsFormAiExpandedWidth';
import { SETTINGS_FORM_AI_Z_INDEX } from '@/settings-form-ai/constants/SettingsFormAiZIndex';
import { useSettingsFormAi } from '@/settings-form-ai/hooks/useSettingsFormAi';
import { settingsFormAiHasSeenIntroState } from '@/settings-form-ai/states/settingsFormAiHasSeenIntroState';
import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
import { EASE_OUT } from '@/ui/theme/constants/EaseOut';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';

const PANEL_CLOSED_SCALE = 0.92;
const LAUNCHER_HIDDEN_SCALE = 0.8;

const StyledAnchor = styled.div`
  bottom: ${themeCssVariables.spacing[6]};
  pointer-events: none;
  position: absolute;
  right: ${themeCssVariables.spacing[6]};
  z-index: ${SETTINGS_FORM_AI_Z_INDEX};
`;

const StyledLauncherSlot = styled(motion.div)`
  bottom: 0;
  display: flex;
  position: absolute;
  right: 0;
`;

const StyledPanel = styled(motion.div)`
  background: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: calc(
    ${themeCssVariables.border.radius.md} + ${themeCssVariables.spacing[1]}
  );
  bottom: 0;
  box-shadow: ${themeCssVariables.boxShadow.strong};
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  max-width: calc(100vw - 2 * ${themeCssVariables.spacing[6]});
  overflow: hidden;
  pointer-events: auto;
  position: absolute;
  right: 0;
  transform-origin: bottom right;
  width: ${SETTINGS_FORM_AI_EXPANDED_WIDTH};
`;

const StyledReplyReveal = styled(motion.div)`
  flex-shrink: 0;
  overflow: hidden;
`;

type SettingsFormAiPanelProps = {
  integration: SettingsFormAiIntegration;
};

export const SettingsFormAiPanel = ({
  integration,
}: SettingsFormAiPanelProps) => {
  const { reply, isRunning, sendMessage, stop } = useSettingsFormAi();
  const { displayName } = useAiChatAssistantProfile();
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [settingsFormAiHasSeenIntro, setSettingsFormAiHasSeenIntro] =
    useAtomState(settingsFormAiHasSeenIntroState);
  const theme = useTheme();

  const open = () => {
    MarkdownRenderer.preload();
    setSettingsFormAiHasSeenIntro(true);
    setIsOpen(true);
  };

  const shouldShowReply =
    isDefined(reply) &&
    (isNonEmptyString(reply.text) ||
      isNonEmptyArray(reply.fieldUpdates) ||
      isDefined(reply.error) ||
      reply.isStopped);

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
        <AnimatePresence initial={false}>
          {isOpen ? (
            <StyledPanel
              key="panel"
              role="dialog"
              aria-label={displayName}
              initial={{ opacity: 0, scale: PANEL_CLOSED_SCALE }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: PANEL_CLOSED_SCALE }}
            >
              <SettingsFormAiHeader
                isRunning={isRunning}
                onMinimize={() => setIsOpen(false)}
              />
              <AnimatePresence initial={false}>
                {shouldShowReply && (
                  <StyledReplyReveal
                    key={reply.runId}
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    <SettingsFormAiReply reply={reply} />
                  </StyledReplyReveal>
                )}
              </AnimatePresence>
              <SettingsFormAiComposer
                text={draft}
                isRunning={isRunning}
                isFollowUp={shouldShowReply}
                onTextChange={setDraft}
                onSend={sendMessage}
                onStop={stop}
                onClose={() => setIsOpen(false)}
              />
            </StyledPanel>
          ) : (
            <StyledLauncherSlot
              key="launcher"
              initial={{ opacity: 0, scale: LAUNCHER_HIDDEN_SCALE }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: LAUNCHER_HIDDEN_SCALE }}
            >
              {!settingsFormAiHasSeenIntro && (
                <SettingsFormAiIntroBubble
                  onOpen={open}
                  onDone={() => setSettingsFormAiHasSeenIntro(true)}
                />
              )}
              <SettingsFormAiLauncher isRunning={isRunning} onOpen={open} />
            </StyledLauncherSlot>
          )}
        </AnimatePresence>
      </StyledAnchor>
    </MotionConfig>
  );
};
