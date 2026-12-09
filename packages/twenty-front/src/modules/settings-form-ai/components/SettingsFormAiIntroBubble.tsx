import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { themeCssVariables } from 'twenty-ui/theme';

import { SETTINGS_FORM_AI_INTRO_BUBBLE_DURATION_IN_SECONDS } from '@/settings-form-ai/constants/SettingsFormAiIntroBubbleDurationInSeconds';

const StyledBubble = styled.button`
  animation: settings-form-ai-intro-bubble
    ${SETTINGS_FORM_AI_INTRO_BUBBLE_DURATION_IN_SECONDS}s ease-out both;
  background: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-bottom-right-radius: ${themeCssVariables.border.radius.xs};
  border-radius: ${themeCssVariables.border.radius.md};
  bottom: calc(100% + ${themeCssVariables.spacing[2]});
  box-shadow: ${themeCssVariables.boxShadow.strong};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  font-family: inherit;
  font-size: ${themeCssVariables.font.size.md};
  line-height: ${themeCssVariables.spacing[4]};
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]};
  pointer-events: auto;
  position: absolute;
  right: 0;
  white-space: nowrap;

  @keyframes settings-form-ai-intro-bubble {
    0% {
      opacity: 0;
    }
    4%,
    96% {
      opacity: 1;
    }
    100% {
      opacity: 0;
    }
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: 2px;
  }
`;

type SettingsFormAiIntroBubbleProps = {
  onOpen: () => void;
  onDone: () => void;
};

export const SettingsFormAiIntroBubble = ({
  onOpen,
  onDone,
}: SettingsFormAiIntroBubbleProps) => {
  const { t } = useLingui();

  return (
    <StyledBubble type="button" onAnimationEnd={onDone} onClick={onOpen}>
      {t`I can help you fill in this form`}
    </StyledBubble>
  );
};
