import { type useRender } from '@base-ui/react/use-render';

import { type PieChartDatum } from '@ui/components/charts/PieChart/types/PieChartDatum';
import { type ChartValueFormatter } from '@ui/components/charts/types/ChartValueFormatter';
import { type ThemeColor } from '@ui/theme';

export type PieChartProps = Omit<
  useRender.ComponentProps<'div'>,
  'children' | 'color'
> & {
  data: PieChartDatum[];
  color?: ThemeColor;
  centerValue?: string;
  centerLabel?: string;
  showLegend?: boolean;
  showValueLabels?: boolean;
  showCategoryLabels?: boolean;
  isLegendInteractive?: boolean;
  isAnimated?: boolean;
  formatValue?: ChartValueFormatter;
  onCategoryClick?: (category: string) => void;
  emptyLabel?: string;
  clickHintLabel?: string;
  previousLabel?: string;
  nextLabel?: string;
};
