import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type KeyboardEvent, useRef, useState } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatAssistantAvatar } from '@/ai-chat/components/AiChatAssistantAvatar';
import { ShimmeringText } from '@/ai-chat/components/ShimmeringText';
import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';
import { SettingsFormAiSendButton } from '@/settings-form-ai/components/SettingsFormAiSendButton';

const EXPAND_TRANSITION = `calc(${themeCssVariables.animation.duration.normal} * 1s) cubic-bezier(0.2, 0.8, 0.2, 1)`;

const COLLAPSED_HEIGHT = `calc(${themeCssVariables.spacing[10]} - 2px)`;
const EXPANDED_HEIGHT = themeCssVariables.spacing[20];
const COMPOSER_INSET = `calc(${themeCssVariables.spacing[2]} - 1px)`;

const StyledComposer = styled.div<{ isExpanded: boolean }>`
  cursor: text;
  flex-shrink: 0;
  height: ${({ isExpanded }) =>
    isExpanded ? EXPANDED_HEIGHT : COLLAPSED_HEIGHT};
  position: relative;
  transition: height ${EXPAND_TRANSITION};

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const StyledAvatar = styled.div<{ isExpanded: boolean }>`
  display: flex;
  left: calc(${themeCssVariables.spacing[2]} + 1px);
  opacity: ${({ isExpanded }) => (isExpanded ? 0 : 1)};
  pointer-events: none;
  position: absolute;
  top: calc(${themeCssVariables.spacing[2]} + 1px);
  transition: opacity ${EXPAND_TRANSITION};

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const StyledTextarea = styled.textarea<{ isExpanded: boolean }>`
  background: transparent;
  border: none;
  color: ${themeCssVariables.font.color.primary};
  font-family: inherit;
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.regular};
  height: ${({ isExpanded }) =>
    isExpanded ? themeCssVariables.spacing[8] : themeCssVariables.spacing[4]};
  left: ${({ isExpanded }) =>
    isExpanded
      ? themeCssVariables.spacing[3]
      : `calc(${themeCssVariables.spacing[9]} + 1px)`};
  line-height: ${themeCssVariables.spacing[4]};
  margin: 0;
  outline: none;
  overflow-x: hidden;
  overflow-y: ${({ isExpanded }) => (isExpanded ? 'auto' : 'hidden')};
  padding: 0;
  position: absolute;
  resize: none;
  right: ${({ isExpanded }) =>
    isExpanded ? themeCssVariables.spacing[2] : themeCssVariables.spacing[10]};
  top: ${({ isExpanded }) =>
    isExpanded
      ? themeCssVariables.spacing[2]
      : `calc(${themeCssVariables.spacing[3]} - 1px)`};
  transition:
    left ${EXPAND_TRANSITION},
    top ${EXPAND_TRANSITION},
    right ${EXPAND_TRANSITION},
    height ${EXPAND_TRANSITION};
  white-space: ${({ isExpanded }) => (isExpanded ? 'pre-wrap' : 'nowrap')};

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }

  &::placeholder {
    color: ${themeCssVariables.font.color.light};
    font-weight: ${themeCssVariables.font.weight.medium};
    opacity: 1;
  }

  &[readonly] {
    color: ${themeCssVariables.font.color.secondary};
    cursor: default;
  }
`;

const StyledRunningPrompt = styled(ShimmeringText)`
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  display: -webkit-box;
  font-size: ${themeCssVariables.font.size.md};
  left: ${themeCssVariables.spacing[3]};
  line-height: ${themeCssVariables.spacing[4]};
  overflow: hidden;
  pointer-events: none;
  position: absolute;
  right: ${themeCssVariables.spacing[2]};
  top: ${themeCssVariables.spacing[2]};
`;

const StyledActions = styled.div`
  align-items: center;
  bottom: ${COMPOSER_INSET};
  display: flex;
  position: absolute;
  right: ${COMPOSER_INSET};
`;

type SettingsFormAiComposerProps = {
  text: string;
  isExpanded: boolean;
  isRunning: boolean;
  isFollowUp: boolean;
  examplePrompt: string;
  runningPrompt: string;
  onTextChange: (text: string) => void;
  onSend: (text: string) => void;
  onStop: () => void;
};

export const SettingsFormAiComposer = ({
  text,
  isExpanded,
  isRunning,
  isFollowUp,
  examplePrompt,
  runningPrompt,
  onTextChange,
  onSend,
  onStop,
}: SettingsFormAiComposerProps) => {
  const { t } = useLingui();
  const { displayName } = useAiChatAssistantProfile();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [isHovered, setIsHovered] = useState(false);

  const hasText = isNonEmptyString(text.trim());
  const shouldShowRunningPrompt =
    isRunning && isExpanded && isNonEmptyString(runningPrompt);

  const getPlaceholder = () => {
    if (shouldShowRunningPrompt) {
      return '';
    }

    if (!isExpanded) {
      return t`Ask ${displayName} to fill this form...`;
    }

    return isFollowUp ? t`Ask a follow-up...` : examplePrompt;
  };

  const focusTextarea = () => textareaRef.current?.focus();

  const send = () => {
    if (!hasText || isRunning) {
      return;
    }

    onSend(text);
    onTextChange('');
  };

  const handleSendClick = () => {
    if (!isExpanded) {
      focusTextarea();

      return;
    }

    send();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const isSendKey =
      event.key === 'Enter' &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing;
    const isEscapeKey = event.key === 'Escape' && !isRunning;

    if (!isSendKey && !isEscapeKey) {
      return;
    }

    event.preventDefault();

    if (isSendKey) {
      send();

      return;
    }

    event.stopPropagation();

    if (hasText) {
      onTextChange('');

      return;
    }

    event.currentTarget.blur();
  };

  return (
    <StyledComposer
      isExpanded={isExpanded}
      onClick={focusTextarea}
      onPointerEnter={(event) => setIsHovered(event.pointerType !== 'touch')}
      onPointerLeave={() => setIsHovered(false)}
    >
      <StyledAvatar isExpanded={isExpanded}>
        <AiChatAssistantAvatar
          size={20}
          activity={isHovered ? 'idle' : 'static'}
        />
      </StyledAvatar>
      <StyledTextarea
        ref={textareaRef}
        isExpanded={isExpanded}
        rows={1}
        aria-label={t`Ask AI to fill this form`}
        placeholder={getPlaceholder()}
        value={text}
        readOnly={isRunning}
        onChange={(event) => onTextChange(event.target.value)}
        onKeyDown={handleKeyDown}
      />
      {shouldShowRunningPrompt && (
        <StyledRunningPrompt>{runningPrompt}</StyledRunningPrompt>
      )}
      <StyledActions onClick={(event) => event.stopPropagation()}>
        <SettingsFormAiSendButton
          isRunning={isRunning}
          onSend={handleSendClick}
          onStop={onStop}
        />
      </StyledActions>
    </StyledComposer>
  );
};
