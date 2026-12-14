import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type DashboardChartFilterValue } from '@/page-layout/dashboard-filters/types/DashboardChartFilterValue';
import { buildPageFilterRecordFilters, isDefined } from 'twenty-shared/utils';

export const buildDashboardChartRecordFilters = ({
  filterValues,
  fieldMetadataItems,
  timeZone,
}: {
  filterValues: DashboardChartFilterValue[];
  fieldMetadataItems: Pick<
    FieldMetadataItem,
    'id' | 'type' | 'isActive' | 'options'
  >[];
  timeZone: string;
}) =>
  buildPageFilterRecordFilters({
    bindings: filterValues.flatMap(
      ({ pageLayoutFilterId, fieldMetadataId }) => {
        const field = fieldMetadataItems.find(
          ({ id }) => id === fieldMetadataId,
        );

        return isDefined(field) && field.isActive
          ? [
              {
                pageLayoutFilterId,
                fieldMetadataId,
                fieldType: field.type,
                optionValues: isDefined(field.options)
                  ? field.options.map((option) => option.value)
                  : null,
              },
            ]
          : [];
      },
    ),
    values: filterValues,
    timeZone,
  }).map(({ fieldMetadataId, operand, value }) => ({
    fieldMetadataId,
    operand,
    value,
  }));
