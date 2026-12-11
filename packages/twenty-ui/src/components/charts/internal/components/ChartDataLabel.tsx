import { COMMON_CHART_CONSTANTS } from '@ui/components/charts/internal/constants/CommonChartConstants';
import { type GraphLabelData } from '@ui/components/charts/internal/types/GraphLabelData';
import { calculateGraphLabelStyles } from '@ui/components/charts/internal/utils/calculateGraphLabelStyles';
import { animated } from '@react-spring/web';
import { isDefined } from '@ui/utilities/utils/isDefined';
import { useTheme } from '@ui/theme';

type ChartDataLabelProps = {
  label: GraphLabelData;
  formatValue?: (value: number) => string;
  offset: number;
  isVerticalLayout: boolean;
};

export const ChartDataLabel = ({
  label,
  formatValue,
  offset,
  isVerticalLayout,
}: ChartDataLabelProps) => {
  const theme = useTheme();

  const styles = calculateGraphLabelStyles(label, offset, isVerticalLayout);

  return (
    <animated.text
      key={label.key}
      x={styles.x}
      y={styles.y}
      textAnchor={styles.textAnchor}
      dominantBaseline={styles.dominantBaseline}
      style={{
        fill: theme.font.color.light,
        fontSize: COMMON_CHART_CONSTANTS.DATA_LABEL_FONT_SIZE,
        fontWeight: theme.font.weight.medium,
        transform: styles.transformOffset,
      }}
    >
      {isDefined(formatValue) ? formatValue(label.value) : label.value}
    </animated.text>
  );
};
