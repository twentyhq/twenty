import { type PersistedRecordFilter } from '@/object-record/record-filter/types/PersistedRecordFilter';
import { usePieChartCenterMetricData } from '@/page-layout/widgets/graph/graph-widget-pie-chart/hooks/usePieChartCenterMetricData';
import { type PieChartDataItemWithColor } from '@/page-layout/widgets/graph/graph-widget-pie-chart/types/PieChartDataItem';
import { useGraphWidgetChartLabels } from '@/page-layout/widgets/graph/hooks/useGraphWidgetChartLabels';
import { useGraphWidgetValueFormatter } from '@/page-layout/widgets/graph/hooks/useGraphWidgetValueFormatter';
import { type GraphColorMode } from '@/page-layout/widgets/graph/types/GraphColorMode';
import { getChartColorProps } from '@/page-layout/widgets/graph/utils/getChartColorProps';
import { type GraphValueFormatOptions } from '@/page-layout/widgets/graph/utils/graphFormatters';
import { isDefined } from 'twenty-shared/utils';
import { PieChart } from 'twenty-ui/components/charts';
import { type PieChartConfiguration } from '~/generated-metadata/graphql';

type GraphWidgetPieChartProps = {
  data: PieChartDataItemWithColor[];
  showLegend?: boolean;
  isLegendInteractive?: boolean;
  id: string;
  objectMetadataItemId: string;
  configuration: PieChartConfiguration;
  colorMode: GraphColorMode;
  onCategoryClick?: (category: string) => void;
  showDataLabels?: boolean;
  showCategoryLabels?: boolean;
  showCenterMetric?: boolean;
  dashboardRecordFilters?: PersistedRecordFilter[];
  tooltipDisplayType?: GraphValueFormatOptions['displayType'];
} & Omit<GraphValueFormatOptions, 'formatNumberFn'>;

export const GraphWidgetPieChart = ({
  data,
  showLegend = true,
  isLegendInteractive = true,
  id,
  objectMetadataItemId,
  configuration,
  colorMode,
  displayType,
  tooltipDisplayType,
  decimals,
  prefix,
  suffix,
  customFormatter,
  onCategoryClick,
  showDataLabels = false,
  showCategoryLabels = false,
  showCenterMetric = true,
  dashboardRecordFilters,
}: GraphWidgetPieChartProps) => {
  const { emptyLabel, clickHintLabel, previousLabel, nextLabel } =
    useGraphWidgetChartLabels();
  const formatValue = useGraphWidgetValueFormatter({
    displayType,
    tooltipDisplayType,
    decimals,
    prefix,
    suffix,
    customFormatter,
  });

  const { centerMetricValue, centerMetricLabel } = usePieChartCenterMetricData({
    objectMetadataItemId,
    configuration,
    skip: !showCenterMetric,
    dashboardRecordFilters,
  });

  const { color, items } = getChartColorProps({ colorMode, items: data });

  return (
    <PieChart
      id={id}
      data={items.map((item) => ({
        category: item.key,
        value: item.value,
        color: item.color,
      }))}
      color={color}
      centerValue={
        showCenterMetric && isDefined(centerMetricValue)
          ? String(centerMetricValue)
          : undefined
      }
      centerLabel={showCenterMetric ? centerMetricLabel : undefined}
      showLegend={showLegend}
      showValueLabels={showDataLabels}
      showCategoryLabels={showCategoryLabels}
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
