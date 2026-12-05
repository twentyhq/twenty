import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { convertDashboardDateFilterValueForField } from '@/page-layout/dashboard-filters/utils/convertDashboardDateFilterValueForField';
import { type getDraftPageLayoutFilters } from '@/page-layout/dashboard-filters/utils/getDraftPageLayoutFilters';
import { type ChartRecordFilter } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

export const getDraftDashboardFilterRulesForChart = ({
  widgetId,
  timeZone,
  draftPageLayoutFilters,
  fieldMetadataItems,
}: {
  widgetId: string;
  timeZone: string;
  draftPageLayoutFilters: Pick<
    ReturnType<typeof getDraftPageLayoutFilters>[number],
    'bindings' | 'defaultValue'
  >[];
  fieldMetadataItems: Pick<FieldMetadataItem, 'id' | 'type' | 'isActive'>[];
}): ChartRecordFilter[] =>
  draftPageLayoutFilters.flatMap(({ bindings, defaultValue }) => {
    const binding = bindings.find(
      ({ pageLayoutWidgetId }) => pageLayoutWidgetId === widgetId,
    );
    const field = fieldMetadataItems.find(
      ({ id }) => id === binding?.fieldMetadataId,
    );

    if (!isDefined(defaultValue) || !isDefined(field) || !field.isActive) {
      return [];
    }

    const value = convertDashboardDateFilterValueForField({
      operand: defaultValue.operand,
      value: defaultValue.value,
      fieldType: field.type,
      timeZone,
    });

    return isDefined(value)
      ? [{ fieldMetadataId: field.id, operand: defaultValue.operand, value }]
      : [];
  });
