import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { DashboardFilterValuesContext } from '@/page-layout/dashboard-filters/contexts/DashboardFilterValuesContext';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { useContext } from 'react';
import { buildPageFilterRecordFilters, isDefined } from 'twenty-shared/utils';

export const useDashboardChartFilterRules = ({
  widgetId,
  fieldMetadataItems,
}: {
  widgetId: string;
  fieldMetadataItems: Pick<FieldMetadataItem, 'id' | 'type' | 'isActive'>[];
}) => {
  const filterValuesByWidgetId = useContext(DashboardFilterValuesContext);
  const { userTimezone } = useUserTimezone();
  const filterValues = filterValuesByWidgetId?.get(widgetId) ?? [];

  return buildPageFilterRecordFilters({
    bindings: filterValues.flatMap(
      ({ pageLayoutFilterId, fieldMetadataId }) => {
        const field = fieldMetadataItems.find(
          ({ id }) => id === fieldMetadataId,
        );

        return isDefined(field) && field.isActive
          ? [{ pageLayoutFilterId, fieldMetadataId, fieldType: field.type }]
          : [];
      },
    ),
    values: filterValues,
    timeZone: userTimezone,
  }).map(({ fieldMetadataId, operand, value }) => ({
    fieldMetadataId,
    operand,
    value,
  }));
};
