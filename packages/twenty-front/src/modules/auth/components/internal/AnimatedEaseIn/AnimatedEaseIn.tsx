import { css } from '@linaria/core';

const styles = {
  fadeIn: css`
    & {
      animation: animated-ease-in-animatedEaseInFadeIn
        calc(var(--t-animation-duration-normal) * 1s) linear;
    }

    @keyframes animated-ease-in-animatedEaseInFadeIn {
      from {
        opacity: 0;
      }
      to {
        opacity: 1;
      }
    }
  `,
};

type AnimatedEaseInProps = {
  children?: React.ReactNode;
};

export const AnimatedEaseIn = ({ children }: AnimatedEaseInProps) => (
  <div className={styles.fadeIn}>{children}</div>
);
