import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { ChartDashboardFilterRules } from '@/side-panel/pages/page-layout/components/ChartDashboardFilterRules';
import { ChartDashboardRecordFilterColumn } from '@/side-panel/pages/page-layout/components/ChartDashboardRecordFilterColumn';
import { useChartDashboardFilterRules } from '@/side-panel/pages/page-layout/hooks/useChartDashboardFilterRules';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

export const useDashboardFilterAdvancedFilterProps = ({
  fieldMetadataItems,
  isEnabled,
}: {
  fieldMetadataItems: Pick<FieldMetadataItem, 'id' | 'isActive'>[];
  isEnabled: boolean;
}) => {
  const { widgetId, rules } = useChartDashboardFilterRules({
    fieldMetadataItems,
  });

  return {
    shouldOfferRecordEntryForEveryRelation: isEnabled,
    RootRecordFilterColumn: isEnabled
      ? ChartDashboardRecordFilterColumn
      : undefined,
    leadingFilterRules:
      isEnabled && isDefined(widgetId) && isNonEmptyArray(rules) ? (
        <ChartDashboardFilterRules widgetId={widgetId} rules={rules} />
      ) : undefined,
  };
};
