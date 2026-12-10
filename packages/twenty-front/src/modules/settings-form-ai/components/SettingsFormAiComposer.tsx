import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import {
  type FocusEvent,
  type KeyboardEvent,
  useId,
  useRef,
  useState,
} from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiModelTierDropdown } from '@/ai-chat/components/AiModelTierDropdown';
import { SettingsFormAiSendButton } from '@/settings-form-ai/components/SettingsFormAiSendButton';
import { SETTINGS_FORM_AI_EXPANDED_WIDTH } from '@/settings-form-ai/constants/SettingsFormAiExpandedWidth';
import { isDropdownOpenComponentState } from '@/ui/layout/dropdown/states/isDropdownOpenComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';

const EXPAND_TRANSITION = `calc(${themeCssVariables.animation.duration.normal} * 1s) cubic-bezier(0.2, 0.8, 0.2, 1)`;

const COLLAPSED_WIDTH = '240px';
const COLLAPSED_HEIGHT = themeCssVariables.spacing[10];
const EXPANDED_HEIGHT = themeCssVariables.spacing[20];

const COMPOSER_INSET = `calc(${themeCssVariables.spacing[2]} - 1px)`;

const StyledComposer = styled.div<{ isExpanded: boolean }>`
  background:
    linear-gradient(
      ${themeCssVariables.background.transparent.lighter},
      ${themeCssVariables.background.transparent.lighter}
    ),
    ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: ${({ isExpanded }) =>
    isExpanded
      ? `calc(${themeCssVariables.border.radius.md} + ${themeCssVariables.spacing[1]})`
      : themeCssVariables.border.radius.xl};
  box-shadow: ${themeCssVariables.boxShadow.strong};
  box-sizing: border-box;
  cursor: ${({ isExpanded }) => (isExpanded ? 'default' : 'text')};
  height: ${({ isExpanded }) =>
    isExpanded ? EXPANDED_HEIGHT : COLLAPSED_HEIGHT};
  max-width: 100%;
  overflow: hidden;
  pointer-events: auto;
  position: relative;
  transition:
    width ${EXPAND_TRANSITION},
    height ${EXPAND_TRANSITION},
    border-radius ${EXPAND_TRANSITION};
  width: ${({ isExpanded }) =>
    isExpanded ? SETTINGS_FORM_AI_EXPANDED_WIDTH : COLLAPSED_WIDTH};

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
    isExpanded ? '34px' : themeCssVariables.spacing[4]};
  left: ${({ isExpanded }) =>
    isExpanded
      ? COMPOSER_INSET
      : `calc(${themeCssVariables.spacing[4]} - 1px)`};
  line-height: ${themeCssVariables.spacing[4]};
  margin: 0;
  outline: none;
  overflow-x: hidden;
  overflow-y: ${({ isExpanded }) => (isExpanded ? 'auto' : 'hidden')};
  padding: 0;
  position: absolute;
  resize: none;
  right: ${({ isExpanded }) =>
    isExpanded
      ? COMPOSER_INSET
      : `calc(${themeCssVariables.spacing[10]} - 1px)`};
  top: ${({ isExpanded }) =>
    isExpanded
      ? COMPOSER_INSET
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

const StyledActions = styled.div`
  align-items: center;
  bottom: ${COMPOSER_INSET};
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  position: absolute;
  right: ${COMPOSER_INSET};
`;

const StyledModelTier = styled.div<{ isExpanded: boolean }>`
  display: flex;
  max-width: ${({ isExpanded }) =>
    isExpanded ? themeCssVariables.spacing[12] : '0'};
  opacity: ${({ isExpanded }) => (isExpanded ? 1 : 0)};
  overflow: hidden;
  transition:
    max-width ${EXPAND_TRANSITION},
    opacity ${EXPAND_TRANSITION};

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

type SettingsFormAiComposerProps = {
  isRunning: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
};

export const SettingsFormAiComposer = ({
  isRunning,
  onSend,
  onStop,
}: SettingsFormAiComposerProps) => {
  const { t } = useLingui();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const modelTierDropdownId = `settings-form-ai-model-tier-${useId()}`;
  const isDropdownOpen = useAtomComponentStateValue(
    isDropdownOpenComponentState,
    modelTierDropdownId,
  );
  const [text, setText] = useState('');
  const [hasFocusWithin, setHasFocusWithin] = useState(false);

  const hasText = isNonEmptyString(text.trim());
  const isExpanded = hasFocusWithin || hasText || isRunning || isDropdownOpen;

  const focusTextarea = () => textareaRef.current?.focus();

  const send = () => {
    if (!hasText) {
      return;
    }

    onSend(text);
    setText('');
    textareaRef.current?.blur();
  };

  const handleSendClick = () => {
    if (!isExpanded) {
      focusTextarea();

      return;
    }

    send();
  };

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setHasFocusWithin(false);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const isSendKey =
      event.key === 'Enter' &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing;
    const isClearKey = event.key === 'Escape' && !isRunning;

    if (!isSendKey && !isClearKey) {
      return;
    }

    event.preventDefault();

    if (isClearKey) {
      event.stopPropagation();
    }

    if (!hasText) {
      event.currentTarget.blur();

      return;
    }

    if (isSendKey) {
      send();

      return;
    }

    setText('');
  };

  return (
    <StyledComposer
      isExpanded={isExpanded}
      onClick={focusTextarea}
      onFocus={() => setHasFocusWithin(true)}
      onBlur={handleBlur}
    >
      <StyledTextarea
        ref={textareaRef}
        isExpanded={isExpanded}
        rows={1}
        aria-label={t`Ask AI to fill this form`}
        placeholder={t`Ask AI to fill this form...`}
        value={text}
        readOnly={isRunning}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={handleKeyDown}
      />
      <StyledActions onClick={(event) => event.stopPropagation()}>
        <StyledModelTier isExpanded={isExpanded} inert={!isExpanded}>
          <AiModelTierDropdown
            dropdownId={modelTierDropdownId}
            disabled={isRunning}
          />
        </StyledModelTier>
        <SettingsFormAiSendButton
          isRunning={isRunning}
          onSend={handleSendClick}
          onStop={onStop}
        />
      </StyledActions>
    </StyledComposer>
  );
};
