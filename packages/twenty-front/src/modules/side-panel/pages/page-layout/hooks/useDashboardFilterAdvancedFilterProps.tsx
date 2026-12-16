import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { DashboardFilterRules } from '@/side-panel/pages/page-layout/components/DashboardFilterRules';
import { DashboardRecordFilterColumn } from '@/side-panel/pages/page-layout/components/DashboardRecordFilterColumn';
import { useDashboardFilterRules } from '@/side-panel/pages/page-layout/hooks/useDashboardFilterRules';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

export const useDashboardFilterAdvancedFilterProps = ({
  fieldMetadataItems,
  isEnabled,
}: {
  fieldMetadataItems: Pick<FieldMetadataItem, 'id' | 'isActive'>[];
  isEnabled: boolean;
}) => {
  const { widgetId, rules } = useDashboardFilterRules({
    fieldMetadataItems,
  });

  return {
    shouldOfferRecordEntryForEveryRelation: isEnabled,
    RootRecordFilterColumn: isEnabled ? DashboardRecordFilterColumn : undefined,
    leadingFilterRules:
      isEnabled && isDefined(widgetId) && isNonEmptyArray(rules) ? (
        <DashboardFilterRules widgetId={widgetId} rules={rules} />
      ) : undefined,
  };
};
