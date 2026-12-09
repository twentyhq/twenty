import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type KeyboardEvent, useRef } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

import { SettingsFormAiSendButton } from '@/settings-form-ai/components/SettingsFormAiSendButton';

const StyledComposer = styled.div`
  background: ${themeCssVariables.background.transparent.lighter};
  border-top: 1px solid ${themeCssVariables.border.color.light};
  cursor: text;
  flex-shrink: 0;
  height: ${themeCssVariables.spacing[20]};
  position: relative;
`;

const StyledTextarea = styled.textarea`
  background: transparent;
  border: none;
  color: ${themeCssVariables.font.color.primary};
  font-family: inherit;
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.regular};
  height: ${themeCssVariables.spacing[8]};
  left: ${themeCssVariables.spacing[3]};
  line-height: ${themeCssVariables.spacing[4]};
  margin: 0;
  outline: none;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 0;
  position: absolute;
  resize: none;
  right: ${themeCssVariables.spacing[2]};
  top: ${themeCssVariables.spacing[2]};
  white-space: pre-wrap;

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

const StyledActions = styled.div`
  align-items: center;
  bottom: ${themeCssVariables.spacing[2]};
  display: flex;
  position: absolute;
  right: ${themeCssVariables.spacing[2]};
`;

type SettingsFormAiComposerProps = {
  text: string;
  isRunning: boolean;
  isFollowUp: boolean;
  onTextChange: (text: string) => void;
  onSend: (text: string) => void;
  onStop: () => void;
  onClose: () => void;
};

export const SettingsFormAiComposer = ({
  text,
  isRunning,
  isFollowUp,
  onTextChange,
  onSend,
  onStop,
  onClose,
}: SettingsFormAiComposerProps) => {
  const { t } = useLingui();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const hasText = isNonEmptyString(text.trim());

  const send = () => {
    if (!hasText || isRunning) {
      return;
    }

    onSend(text);
    onTextChange('');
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

    onClose();
  };

  return (
    <StyledComposer onClick={() => textareaRef.current?.focus()}>
      <StyledTextarea
        ref={textareaRef}
        rows={1}
        autoFocus
        aria-label={t`Ask AI to fill this form`}
        placeholder={
          isFollowUp ? t`Ask a follow-up...` : t`Ask AI to fill this form...`
        }
        value={text}
        readOnly={isRunning}
        onChange={(event) => onTextChange(event.target.value)}
        onKeyDown={handleKeyDown}
      />
      <StyledActions onClick={(event) => event.stopPropagation()}>
        <SettingsFormAiSendButton
          isRunning={isRunning}
          onSend={send}
          onStop={onStop}
        />
      </StyledActions>
    </StyledComposer>
  );
};
