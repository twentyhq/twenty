import { useGraphWidgetChartLabels } from '@/page-layout/widgets/graph/hooks/useGraphWidgetChartLabels';
import { useGraphWidgetValueFormatter } from '@/page-layout/widgets/graph/hooks/useGraphWidgetValueFormatter';
import { type BarChartSeriesWithColor } from '@/page-layout/widgets/graph/graph-widget-bar-chart/types/BarChartSeries';
import { type GraphColorMode } from '@/page-layout/widgets/graph/types/GraphColorMode';
import { getChartColorProps } from '@/page-layout/widgets/graph/utils/getChartColorProps';
import { type GraphValueFormatOptions } from '@/page-layout/widgets/graph/utils/graphFormatters';
import { isSidePanelAnimatingState } from '@/side-panel/states/isSidePanelAnimatingState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { BarChart, type ChartDatum } from 'twenty-ui/components/charts';
import { BarChartLayout } from '~/generated-metadata/graphql';

type GraphWidgetBarChartProps = {
  axisDisplayType?: GraphValueFormatOptions['displayType'];
  colorMode: GraphColorMode;
  data: ChartDatum[];
  groupMode?: 'grouped' | 'stacked';
  id: string;
  indexBy: string;
  isWidgetMoving?: boolean;
  keys: string[];
  layout?: BarChartLayout;
  omitNullValues?: boolean;
  onCategoryClick?: (category: string) => void;
  rangeMax?: number;
  rangeMin?: number;
  series?: BarChartSeriesWithColor[];
  seriesLabels?: Record<string, string>;
  showGrid?: boolean;
  showLegend?: boolean;
  isLegendInteractive?: boolean;
  showValues?: boolean;
  tooltipDisplayType?: GraphValueFormatOptions['displayType'];
  xAxisLabel?: string;
  yAxisLabel?: string;
} & Omit<GraphValueFormatOptions, 'formatNumberFn'>;

export const GraphWidgetBarChart = ({
  data,
  indexBy,
  isWidgetMoving = false,
  keys,
  series,
  showLegend = true,
  isLegendInteractive = true,
  showGrid = true,
  showValues = false,
  xAxisLabel,
  yAxisLabel,
  id,
  layout = BarChartLayout.VERTICAL,
  groupMode = 'grouped',
  colorMode,
  seriesLabels,
  rangeMin,
  rangeMax,
  omitNullValues = false,
  displayType,
  axisDisplayType,
  tooltipDisplayType,
  decimals,
  prefix,
  suffix,
  customFormatter,
  onCategoryClick,
}: GraphWidgetBarChartProps) => {
  const isSidePanelAnimating = useAtomStateValue(isSidePanelAnimatingState);
  const { emptyLabel, clickHintLabel, previousLabel, nextLabel } =
    useGraphWidgetChartLabels();
  const formatValue = useGraphWidgetValueFormatter({
    displayType,
    axisDisplayType,
    tooltipDisplayType,
    decimals,
    prefix,
    suffix,
    customFormatter,
  });

  const seriesByKey = new Map(series?.map((item) => [item.key, item]));

  const { color, items: chartSeries } = getChartColorProps({
    colorMode,
    items: keys.map((key) => ({
      key,
      label: seriesByKey.get(key)?.label ?? seriesLabels?.[key] ?? key,
      color: seriesByKey.get(key)?.color,
    })),
  });

  const isVertical = layout === BarChartLayout.VERTICAL;

  return (
    <BarChart
      id={id}
      data={data}
      categoryKey={indexBy}
      series={chartSeries}
      layout={isVertical ? 'vertical' : 'horizontal'}
      stacked={groupMode === 'stacked'}
      color={color}
      valueAxisMin={rangeMin}
      valueAxisMax={rangeMax}
      categoryAxisLabel={isVertical ? xAxisLabel : yAxisLabel}
      valueAxisLabel={isVertical ? yAxisLabel : xAxisLabel}
      showGrid={showGrid}
      showLegend={showLegend}
      showValueLabels={showValues}
      hideZeroValueLabels={omitNullValues}
      isLegendInteractive={isLegendInteractive}
      isAnimated={!isSidePanelAnimating && !isWidgetMoving}
      formatValue={formatValue}
      onCategoryClick={onCategoryClick}
      emptyLabel={emptyLabel}
      clickHintLabel={clickHintLabel}
      previousLabel={previousLabel}
      nextLabel={nextLabel}
    />
  );
};
