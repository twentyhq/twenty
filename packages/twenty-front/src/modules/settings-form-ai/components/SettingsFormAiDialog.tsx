import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { AnimatePresence, motion } from 'framer-motion';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';
import { SettingsFormAiComposer } from '@/settings-form-ai/components/SettingsFormAiComposer';
import { SettingsFormAiHeader } from '@/settings-form-ai/components/SettingsFormAiHeader';
import { SettingsFormAiReply } from '@/settings-form-ai/components/SettingsFormAiReply';
import { SETTINGS_FORM_AI_EXPANDED_WIDTH } from '@/settings-form-ai/constants/SettingsFormAiExpandedWidth';
import { type SettingsFormAiReply as SettingsFormAiReplyType } from '@/settings-form-ai/types/SettingsFormAiReply';

const DIALOG_CLOSED_SCALE = 0.92;

const StyledDialog = styled(motion.div)`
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

type SettingsFormAiDialogProps = {
  reply: SettingsFormAiReplyType | null;
  isRunning: boolean;
  draft: string;
  onDraftChange: (draft: string) => void;
  onSend: (text: string) => void;
  onStop: () => void;
  onMinimize: () => void;
};

export const SettingsFormAiDialog = ({
  reply,
  isRunning,
  draft,
  onDraftChange,
  onSend,
  onStop,
  onMinimize,
}: SettingsFormAiDialogProps) => {
  const { displayName } = useAiChatAssistantProfile();

  const shouldShowReply =
    isDefined(reply) &&
    (isNonEmptyString(reply.text) ||
      isNonEmptyArray(reply.fieldUpdates) ||
      isDefined(reply.error) ||
      reply.isStopped);

  return (
    <StyledDialog
      role="dialog"
      aria-label={displayName}
      initial={{ opacity: 0, scale: DIALOG_CLOSED_SCALE }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: DIALOG_CLOSED_SCALE }}
    >
      <SettingsFormAiHeader isRunning={isRunning} onMinimize={onMinimize} />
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
        onTextChange={onDraftChange}
        onSend={onSend}
        onStop={onStop}
        onClose={onMinimize}
      />
    </StyledDialog>
  );
};
