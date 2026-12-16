import { type useRender } from '@base-ui/react/use-render';

import { type ChartDatum } from '@ui/components/charts/types/ChartDatum';
import { type ChartSeries } from '@ui/components/charts/types/ChartSeries';
import { type ChartValueFormatter } from '@ui/components/charts/types/ChartValueFormatter';
import { type ThemeColor } from '@ui/theme';

export type LineChartProps = Omit<
  useRender.ComponentProps<'div'>,
  'children' | 'color'
> & {
  data: ChartDatum[];
  categoryKey: string;
  series: ChartSeries[];
  stacked?: boolean;
  showArea?: boolean;
  color?: ThemeColor;
  valueAxisMin?: number;
  valueAxisMax?: number;
  categoryAxisLabel?: string;
  valueAxisLabel?: string;
  showGrid?: boolean;
  showLegend?: boolean;
  showValueLabels?: boolean;
  hideZeroValueLabels?: boolean;
  isLegendInteractive?: boolean;
  isAnimated?: boolean;
  formatValue?: ChartValueFormatter;
  onCategoryClick?: (category: string) => void;
  emptyLabel?: string;
  clickHintLabel?: string;
  previousLabel?: string;
  nextLabel?: string;
};
