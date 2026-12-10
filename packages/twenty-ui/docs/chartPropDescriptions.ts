import { type BarChartProps } from '../src/components/charts/BarChart/types/BarChartProps';
import { type LineChartProps } from '../src/components/charts/LineChart/types/LineChartProps';
import { type PieChartProps } from '../src/components/charts/PieChart/types/PieChartProps';

const SHARED_CHART_PROP_DESCRIPTIONS = {
  color:
    'Theme color shaded across series or slices that have no color of their own. Without it, the chart palette is assigned in alphabetical order of keys, so colors do not depend on series order or on which series the legend hides.',
  showLegend: 'Shows the legend below the plot when there are several items.',
  showValueLabels: 'Draws each value next to its bar, point or slice.',
  isLegendInteractive:
    'Lets legend items toggle their series and highlight it on hover. At least one series always stays visible.',
  isAnimated:
    'Animates data changes. Turn it off while the container is being resized or moved.',
  formatValue:
    'Formats numbers. The second argument says where the value is shown: `axis` ticks, value `label`s or the `tooltip`. Defaults to compact numbers on axes and two decimals elsewhere.',
  onCategoryClick:
    'Called with the category of the clicked bar, point or slice. Also adds a click hint to the tooltip.',
  emptyLabel: 'Text shown when there is nothing to plot.',
  clickHintLabel: 'Tooltip hint shown when `onCategoryClick` is set.',
  previousLabel: 'Accessible label of the previous legend page button.',
  nextLabel: 'Accessible label of the next legend page button.',
  ref: 'Ref forwarded to the rendered root element, a div by default.',
  className: 'Additional CSS class applied to the root element.',
  style: 'Inline styles applied to the root element.',
  render:
    'Replace the root div or compose it with another component. Native props and refs target the rendered root.',
};

const CARTESIAN_CHART_PROP_DESCRIPTIONS = {
  data: 'Rows to plot, one per category. Each row holds the category under `categoryKey` and one number per series key. A missing key skips the value; `null` leaves a gap in a line.',
  categoryKey: 'Row key holding the category label.',
  series:
    'Series to plot, in order. `label` defaults to the key; `color` is a theme color that overrides the chart color.',
  stacked: 'Stacks series on top of each other instead of side by side.',
  valueAxisMin:
    'Lower bound of the value axis. Defaults to zero, or to the data minimum when values go negative.',
  valueAxisMax:
    'Upper bound of the value axis. Defaults to the data maximum plus some headroom.',
  categoryAxisLabel: 'Title of the category axis.',
  valueAxisLabel: 'Title of the value axis.',
  showGrid: 'Draws grid lines along the value axis.',
  hideZeroValueLabels: 'Skips value labels for zero values.',
};

export const BAR_CHART_PROP_DESCRIPTIONS = {
  ...SHARED_CHART_PROP_DESCRIPTIONS,
  ...CARTESIAN_CHART_PROP_DESCRIPTIONS,
  layout:
    '`vertical` draws columns with categories along the bottom; `horizontal` draws bars with categories along the left.',
} satisfies Partial<Record<keyof BarChartProps, string>>;

export const LINE_CHART_PROP_DESCRIPTIONS = {
  ...SHARED_CHART_PROP_DESCRIPTIONS,
  ...CARTESIAN_CHART_PROP_DESCRIPTIONS,
  showArea: 'Fills the area under each line with a gradient.',
} satisfies Partial<Record<keyof LineChartProps, string>>;

export const PIE_CHART_PROP_DESCRIPTIONS = {
  ...SHARED_CHART_PROP_DESCRIPTIONS,
  data: 'Slices to draw, one per category. `color` is a theme color that overrides the chart color.',
  centerValue: 'Metric shown in the middle of the donut, already formatted.',
  centerLabel: 'Caption shown under `centerValue`.',
  showValueLabels:
    'Draws each value and its share next to its slice. Slices thinner than 10° get no label; their tooltip still shows the value.',
  showCategoryLabels:
    'Names each slice next to it. Slices thinner than 10° get no label; their tooltip still names them.',
} satisfies Partial<Record<keyof PieChartProps, string>>;
