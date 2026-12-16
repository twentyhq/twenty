import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type DashboardWidgetFilterValue } from '@/page-layout/dashboard-filters/types/DashboardWidgetFilterValue';
import { buildPageFilterRecordFilters, isDefined } from 'twenty-shared/utils';

export const buildDashboardWidgetRecordFilters = ({
  filterValues,
  fieldMetadataItems,
  timeZone,
}: {
  filterValues: DashboardWidgetFilterValue[];
  fieldMetadataItems: Pick<
    FieldMetadataItem,
    'id' | 'type' | 'isActive' | 'options'
  >[];
  timeZone: string;
}) =>
  buildPageFilterRecordFilters({
    bindings: filterValues.flatMap(
      ({
        pageLayoutFilterId,
        fieldMetadataId,
        relationTargetFieldMetadataId,
        subFieldName,
      }) => {
        const field = fieldMetadataItems.find(
          ({ id }) => id === fieldMetadataId,
        );
        const filteredField = isDefined(relationTargetFieldMetadataId)
          ? fieldMetadataItems.find(
              ({ id }) => id === relationTargetFieldMetadataId,
            )
          : field;

        return isDefined(field) &&
          field.isActive &&
          isDefined(filteredField) &&
          filteredField.isActive
          ? [
              {
                pageLayoutFilterId,
                fieldMetadataId,
                relationTargetFieldMetadataId,
                subFieldName,
                fieldType: filteredField.type,
                optionValues: isDefined(filteredField.options)
                  ? filteredField.options.map((option) => option.value)
                  : null,
              },
            ]
          : [];
      },
    ),
    values: filterValues,
    timeZone,
  }).map(
    ({
      fieldMetadataId,
      relationTargetFieldMetadataId,
      subFieldName,
      operand,
      value,
    }) => ({
      fieldMetadataId,
      relationTargetFieldMetadataId,
      subFieldName,
      operand,
      value,
    }),
  );
