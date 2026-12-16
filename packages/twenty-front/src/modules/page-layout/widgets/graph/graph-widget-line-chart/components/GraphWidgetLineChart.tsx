import { type LineChartSeriesWithColor } from '@/page-layout/widgets/graph/graph-widget-line-chart/types/LineChartSeriesWithColor';
import {
  convertLineChartSeriesToRows,
  LINE_CHART_CATEGORY_KEY,
} from '@/page-layout/widgets/graph/graph-widget-line-chart/utils/convertLineChartSeriesToRows';
import { useGraphWidgetChartLabels } from '@/page-layout/widgets/graph/hooks/useGraphWidgetChartLabels';
import { useGraphWidgetValueFormatter } from '@/page-layout/widgets/graph/hooks/useGraphWidgetValueFormatter';
import { type GraphColorMode } from '@/page-layout/widgets/graph/types/GraphColorMode';
import { getChartColorProps } from '@/page-layout/widgets/graph/utils/getChartColorProps';
import { type GraphValueFormatOptions } from '@/page-layout/widgets/graph/utils/graphFormatters';
import { useMemo } from 'react';
import { LineChart } from 'twenty-ui/components/charts';

type GraphWidgetLineChartProps = {
  axisDisplayType?: GraphValueFormatOptions['displayType'];
  data: LineChartSeriesWithColor[];
  showLegend?: boolean;
  isLegendInteractive?: boolean;
  showGrid?: boolean;
  enablePointLabel?: boolean;
  xAxisLabel?: string;
  enableArea?: boolean;
  yAxisLabel?: string;
  id: string;
  rangeMin?: number;
  rangeMax?: number;
  omitNullValues?: boolean;
  groupMode?: 'stacked';
  colorMode: GraphColorMode;
  onCategoryClick?: (category: string) => void;
  tooltipDisplayType?: GraphValueFormatOptions['displayType'];
} & Omit<GraphValueFormatOptions, 'formatNumberFn'>;

export const GraphWidgetLineChart = ({
  data,
  showLegend = true,
  isLegendInteractive = true,
  showGrid = true,
  enableArea = true,
  enablePointLabel = false,
  xAxisLabel,
  yAxisLabel,
  id,
  rangeMin,
  rangeMax,
  omitNullValues = false,
  displayType,
  axisDisplayType,
  tooltipDisplayType,
  groupMode,
  colorMode,
  decimals,
  prefix,
  suffix,
  customFormatter,
  onCategoryClick,
}: GraphWidgetLineChartProps) => {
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

  const rows = useMemo(() => convertLineChartSeriesToRows(data), [data]);

  const { color, items: series } = getChartColorProps({
    colorMode,
    items: data.map(({ key, label, color }) => ({ key, label, color })),
  });

  return (
    <LineChart
      id={id}
      data={rows}
      categoryKey={LINE_CHART_CATEGORY_KEY}
      series={series}
      stacked={groupMode === 'stacked'}
      color={color}
      valueAxisMin={rangeMin}
      valueAxisMax={rangeMax}
      categoryAxisLabel={xAxisLabel}
      valueAxisLabel={yAxisLabel}
      showArea={enableArea}
      showGrid={showGrid}
      showLegend={showLegend}
      showValueLabels={enablePointLabel}
      hideZeroValueLabels={omitNullValues}
      isLegendInteractive={isLegendInteractive}
      formatValue={formatValue}
      onCategoryClick={onCategoryClick}
      emptyLabel={emptyLabel}
      clickHintLabel={clickHintLabel}
      previousLabel={previousLabel}
      nextLabel={nextLabel}
    />
  );
};
