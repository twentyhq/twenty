import { css } from '@linaria/core';
import { useTheme } from 'twenty-ui/theme';

const styles = {
  animatedPath: css`
    & {
      animation: animated-checkmark-draw-checkmark 0.5s ease forwards;
    }

    @keyframes animated-checkmark-draw-checkmark {
      from {
        stroke-dashoffset: 1;
      }
      to {
        stroke-dashoffset: 0;
      }
    }
  `,
};

export type AnimatedCheckmarkProps = {
  isAnimating?: boolean;
  color?: string;
};

export const AnimatedCheckmark = ({
  isAnimating = false,
  color,
}: AnimatedCheckmarkProps) => {
  const theme = useTheme();

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 52 52"
      width={28}
      height={28}
    >
      <path
        className={isAnimating ? styles.animatedPath : undefined}
        fill="none"
        stroke={color ?? theme.grayScale.gray1}
        strokeWidth={4}
        d="M14 27l7.8 7.8L38 14"
        pathLength="1"
        strokeDasharray="1"
        strokeDashoffset={isAnimating ? 0 : 1}
      />
    </svg>
  );
};
