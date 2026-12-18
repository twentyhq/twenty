import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type DashboardWidgetFilterValue } from '@/page-layout/dashboard-filters/types/DashboardWidgetFilterValue';
import { getDashboardFilterBindingFilteredField } from '@/page-layout/dashboard-filters/utils/getDashboardFilterBindingFilteredField';
import { type FirstDayOfTheWeek } from 'twenty-shared/types';
import { buildPageFilterRecordFilters, isDefined } from 'twenty-shared/utils';

export const buildDashboardWidgetRecordFilters = ({
  filterValues,
  fieldMetadataItems,
  fieldMetadataItemByIdMap,
  timeZone,
  firstDayOfTheWeek,
}: {
  filterValues: DashboardWidgetFilterValue[];
  fieldMetadataItems: Pick<FieldMetadataItem, 'id'>[];
  fieldMetadataItemByIdMap: Map<
    string,
    Pick<FieldMetadataItem, 'type' | 'isActive' | 'relation' | 'options'>
  >;
  timeZone: string;
  firstDayOfTheWeek: FirstDayOfTheWeek;
}) =>
  buildPageFilterRecordFilters({
    bindings: filterValues.flatMap(
      ({
        pageLayoutFilterId,
        fieldMetadataId,
        relationTargetFieldMetadataId,
        subFieldName,
      }) => {
        if (!fieldMetadataItems.some(({ id }) => id === fieldMetadataId)) {
          return [];
        }

        const filteredField = getDashboardFilterBindingFilteredField({
          bindingField: { fieldMetadataId, relationTargetFieldMetadataId },
          fieldMetadataItemByIdMap,
        });

        return isDefined(filteredField)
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
    firstDayOfTheWeek,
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
