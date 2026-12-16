import { animated, easings, useTransition } from '@react-spring/web';
import { useContext } from 'react';

import { ChartLabelsContext } from '@ui/components/charts/internal/contexts/ChartLabelsContext';
import { useTheme } from '@ui/theme';
import { isDefined } from '@ui/utilities/utils/isDefined';

import styles from './PieChartCenter.module.scss';

type PieChartCenterProps = {
  value?: string;
  label?: string;
  hasNoData: boolean;
};

type PieChartCenterContent = 'empty' | 'metric' | null;

export const PieChartCenter = ({
  value,
  label,
  hasNoData,
}: PieChartCenterProps) => {
  const theme = useTheme();
  const { emptyLabel } = useContext(ChartLabelsContext);

  const content: PieChartCenterContent = hasNoData
    ? 'empty'
    : isDefined(value) || isDefined(label)
      ? 'metric'
      : null;

  const transition = useTransition(content, {
    from: { opacity: 0 },
    enter: { opacity: 1 },
    leave: { opacity: 0 },
    config: {
      duration: theme.animation.duration.fast * 1000,
      easing: easings.easeInOutQuad,
    },
  });

  return transition(
    (style, item) =>
      isDefined(item) && (
        <animated.div className={styles.center} style={style}>
          {item === 'empty' ? (
            <span className={styles.empty}>{emptyLabel}</span>
          ) : (
            <>
              <span className={styles.value}>{value}</span>
              <span className={styles.label}>{label}</span>
            </>
          )}
        </animated.div>
      ),
  );
};
