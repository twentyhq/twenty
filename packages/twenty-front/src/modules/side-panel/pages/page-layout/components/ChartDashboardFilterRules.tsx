import { AdvancedFilterContext } from '@/object-record/advanced-filter/states/context/AdvancedFilterContext';
import { ChartDashboardFilterRule } from '@/side-panel/pages/page-layout/components/ChartDashboardFilterRule';
import { useChartDashboardFilterRules } from '@/side-panel/pages/page-layout/hooks/useChartDashboardFilterRules';
import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';

export const ChartDashboardFilterRules = () => {
  const { objectMetadataItem } = useContext(AdvancedFilterContext);
  const { widgetId, rules } = useChartDashboardFilterRules({
    fieldMetadataItems: objectMetadataItem.fields,
  });

  if (!isDefined(widgetId)) {
    return null;
  }

  return rules.map(({ filterId, fieldMetadataId }, index) => (
    <ChartDashboardFilterRule
      key={filterId}
      widgetId={widgetId}
      filterId={filterId}
      fieldMetadataId={fieldMetadataId}
      isFirstCondition={index === 0}
    />
  ));
};
