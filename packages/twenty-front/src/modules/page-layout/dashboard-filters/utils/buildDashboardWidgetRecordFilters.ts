import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type DashboardWidgetFilterValue } from '@/page-layout/dashboard-filters/types/DashboardWidgetFilterValue';
import { getDashboardFilterBindingFilteredFieldOnObject } from '@/page-layout/dashboard-filters/utils/getDashboardFilterBindingFilteredFieldOnObject';
import { buildPageFilterRecordFilters, isDefined } from 'twenty-shared/utils';

export const buildDashboardWidgetRecordFilters = ({
  filterValues,
  objectMetadataId,
  fieldMetadataItemByIdMap,
  timeZone,
}: {
  filterValues: DashboardWidgetFilterValue[];
  objectMetadataId: string;
  fieldMetadataItemByIdMap: Map<
    string,
    Pick<
      FieldMetadataItem,
      'objectMetadataId' | 'type' | 'isActive' | 'relation' | 'options'
    >
  >;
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
        const filteredField = getDashboardFilterBindingFilteredFieldOnObject({
          bindingField: { fieldMetadataId, relationTargetFieldMetadataId },
          objectMetadataId,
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
