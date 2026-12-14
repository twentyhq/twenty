import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledFadeIn = styled.div`
  &:empty {
    display: none;
  }

  @media (prefers-reduced-motion: no-preference) {
    &[data-is-animated] {
      animation: ai-chat-fade-in
        calc(${themeCssVariables.animation.duration.normal} * 1s) ease-out both;
    }
  }

  @keyframes ai-chat-fade-in {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
`;

type AiChatFadeInProps = {
  children: ReactNode;
  isAnimated?: boolean;
};

export const AiChatFadeIn = ({
  children,
  isAnimated = true,
}: AiChatFadeInProps) => (
  <StyledFadeIn data-is-animated={isAnimated || undefined}>
    {children}
  </StyledFadeIn>
);
