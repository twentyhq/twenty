import { ChartDashboardFilterRule } from '@/side-panel/pages/page-layout/components/ChartDashboardFilterRule';
import { type getChartDashboardFilterRules } from '@/side-panel/pages/page-layout/utils/getChartDashboardFilterRules';

type ChartDashboardFilterRulesProps = {
  widgetId: string;
  rules: ReturnType<typeof getChartDashboardFilterRules>;
};

export const ChartDashboardFilterRules = ({
  widgetId,
  rules,
}: ChartDashboardFilterRulesProps) =>
  rules.map(({ filterId, fieldMetadataId }, index) => (
    <ChartDashboardFilterRule
      key={filterId}
      widgetId={widgetId}
      filterId={filterId}
      fieldMetadataId={fieldMetadataId}
      isFirstCondition={index === 0}
    />
  ));
