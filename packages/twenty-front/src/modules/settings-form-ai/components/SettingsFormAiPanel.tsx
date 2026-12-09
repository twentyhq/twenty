import { styled } from '@linaria/react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useState } from 'react';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { MarkdownRenderer } from '@/ai-chat/message-content/components/MarkdownRenderer';
import { SettingsFormAiDialog } from '@/settings-form-ai/components/SettingsFormAiDialog';
import { SettingsFormAiEffect } from '@/settings-form-ai/components/SettingsFormAiEffect';
import { SettingsFormAiIntroBubble } from '@/settings-form-ai/components/SettingsFormAiIntroBubble';
import { SettingsFormAiLauncher } from '@/settings-form-ai/components/SettingsFormAiLauncher';
import { SETTINGS_FORM_AI_Z_INDEX } from '@/settings-form-ai/constants/SettingsFormAiZIndex';
import { useSettingsFormAi } from '@/settings-form-ai/hooks/useSettingsFormAi';
import { settingsFormAiHasSeenIntroState } from '@/settings-form-ai/states/settingsFormAiHasSeenIntroState';
import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
import { EASE_OUT } from '@/ui/theme/constants/EaseOut';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';

const LAUNCHER_HIDDEN_SCALE = 0.8;

const StyledAnchor = styled.div`
  bottom: ${themeCssVariables.spacing[6]};
  left: ${themeCssVariables.spacing[6]};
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

type SettingsFormAiPanelProps = {
  integration: SettingsFormAiIntegration;
};

export const SettingsFormAiPanel = ({
  integration,
}: SettingsFormAiPanelProps) => {
  const { reply, isRunning, sendMessage, stop } = useSettingsFormAi();
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [shouldFocusLauncher, setShouldFocusLauncher] = useState(false);
  const [settingsFormAiHasSeenIntro, setSettingsFormAiHasSeenIntro] =
    useAtomState(settingsFormAiHasSeenIntroState);
  const theme = useTheme();

  const open = () => {
    MarkdownRenderer.preload();
    setSettingsFormAiHasSeenIntro(true);
    setIsOpen(true);
  };

  const minimize = () => {
    setShouldFocusLauncher(true);
    setIsOpen(false);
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
        <AnimatePresence initial={false}>
          {isOpen ? (
            <SettingsFormAiDialog
              key="dialog"
              reply={reply}
              isRunning={isRunning}
              draft={draft}
              onDraftChange={setDraft}
              onSend={sendMessage}
              onStop={stop}
              onMinimize={minimize}
            />
          ) : (
            <StyledLauncherSlot
              key="launcher"
              initial={{ opacity: 0, scale: LAUNCHER_HIDDEN_SCALE }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: LAUNCHER_HIDDEN_SCALE }}
            >
              {!settingsFormAiHasSeenIntro && (
                <SettingsFormAiIntroBubble onOpen={open} />
              )}
              <SettingsFormAiLauncher
                isRunning={isRunning}
                shouldFocus={shouldFocusLauncher}
                onOpen={open}
              />
            </StyledLauncherSlot>
          )}
        </AnimatePresence>
      </StyledAnchor>
    </MotionConfig>
  );
};
