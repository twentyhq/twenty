import { isNonEmptyString, isObject } from '@sniptt/guards';
import qs from 'qs';

import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { useObjectNameSingularFromPlural } from '@/object-metadata/hooks/useObjectNameSingularFromPlural';
import { isCompositeFieldType } from '@/object-record/object-filter-dropdown/utils/isCompositeFieldType';
import { type RecordFilterGroup } from '@/object-record/record-filter-group/types/RecordFilterGroup';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { filterUrlQueryParamsSchema } from '@/views/schemas/filterUrlQueryParamsSchema';
import { type ViewFilter } from '@/views/types/ViewFilter';
import { deserializeUrlRecursiveFilterGroup } from '@/views/utils/deserializeUrlRecursiveFilterGroup';
import { findUrlFilterRelationTargetFieldMetadataItem } from '@/views/utils/findUrlFilterRelationTargetFieldMetadataItem';
import { splitFieldNameIntoBaseAndSubField } from '@/views/utils/splitFieldNameIntoBaseAndSubField';
import { useCallback } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { type ViewFilterOperand } from 'twenty-shared/types';
import { isDefined, isExpectedSubFieldName } from 'twenty-shared/utils';

export const useFiltersFromQueryParams = () => {
  const [searchParams] = useSearchParams();
  const { objectNamePlural = '' } = useParams();
  const { objectNameSingular } = useObjectNameSingularFromPlural({
    objectNamePlural,
  });
  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular,
  });
  const { objectMetadataItems } = useObjectMetadataItems();

  const queryParamsValidation = filterUrlQueryParamsSchema.safeParse(
    qs.parse(searchParams.toString()),
  );

  const getFiltersFromQueryParams = useCallback((): ViewFilter[] => {
    if (!queryParamsValidation.success) {
      return [];
    }

    const filterQueryParams = queryParamsValidation.data.filter;
    const filterDisplayValueQueryParams =
      queryParamsValidation.data.filterDisplayValue;

    if (
      !isDefined(filterQueryParams) ||
      Object.entries(filterQueryParams).length === 0
    ) {
      return [];
    }

    const filters: (ViewFilter | null)[] = [];

    for (const [fieldName, filterFromURL] of Object.entries(
      filterQueryParams,
    )) {
      for (const [filterOperandFromURL, filterValueFromURL] of Object.entries(
        filterFromURL,
      )) {
        const filter = ((): ViewFilter | null => {
          const { baseFieldName, subFieldName } =
            splitFieldNameIntoBaseAndSubField(fieldName);

          const fieldMetadataItem = objectMetadataItem.fields.find(
            (field) => field.name === baseFieldName,
          );

          if (!fieldMetadataItem) {
            return null;
          }

          const relationTargetFieldMetadataItem = isNonEmptyString(subFieldName)
            ? findUrlFilterRelationTargetFieldMetadataItem({
                fieldMetadataItem,
                relationTargetFieldName: subFieldName,
                objectMetadataItems,
              })
            : undefined;

          if (
            isDefined(subFieldName) &&
            isNonEmptyString(subFieldName) &&
            !isDefined(relationTargetFieldMetadataItem)
          ) {
            if (!isCompositeFieldType(fieldMetadataItem.type)) {
              return null;
            }

            if (
              !isExpectedSubFieldName(
                fieldMetadataItem.type as Parameters<
                  typeof isExpectedSubFieldName
                >[0],
                subFieldName as Parameters<typeof isExpectedSubFieldName>[1],
                subFieldName,
              )
            ) {
              return null;
            }
          }

          const filterValueAsString =
            Array.isArray(filterValueFromURL) || isObject(filterValueFromURL)
              ? JSON.stringify(filterValueFromURL)
              : (filterValueFromURL as string);

          const displayValueFromURL =
            filterDisplayValueQueryParams?.[fieldName]?.[
              filterOperandFromURL as ViewFilterOperand
            ];

          const displayValue = isNonEmptyString(displayValueFromURL)
            ? displayValueFromURL
            : filterValueAsString;

          const filterId = `tmp-${[
            fieldName,
            filterOperandFromURL,
            filterValueFromURL,
          ].join('-')}`;

          return {
            id: filterId,
            fieldMetadataId: fieldMetadataItem.id,
            operand: filterOperandFromURL as ViewFilterOperand,
            value: filterValueAsString,
            displayValue,
            subFieldName:
              subFieldName && !isDefined(relationTargetFieldMetadataItem)
                ? (subFieldName as ViewFilter['subFieldName'])
                : undefined,
            relationTargetFieldMetadataId: relationTargetFieldMetadataItem?.id,
          };
        })();

        filters.push(filter);
      }
    }

    return filters.filter(isDefined);
  }, [queryParamsValidation, objectMetadataItem.fields, objectMetadataItems]);

  const filterGroupQueryParams = queryParamsValidation.success
    ? queryParamsValidation.data.filterGroup
    : undefined;

  const getFilterGroupsFromQueryParams = useCallback((): {
    recordFilters: RecordFilter[];
    recordFilterGroups: RecordFilterGroup[];
  } => {
    if (!isDefined(filterGroupQueryParams)) {
      return { recordFilters: [], recordFilterGroups: [] };
    }

    return deserializeUrlRecursiveFilterGroup({
      urlRecursiveFilterGroup: filterGroupQueryParams as Parameters<
        typeof deserializeUrlRecursiveFilterGroup
      >[0]['urlRecursiveFilterGroup'],
      objectMetadataItem,
      objectMetadataItems,
      positionInParent: 0,
    });
  }, [filterGroupQueryParams, objectMetadataItem, objectMetadataItems]);

  return {
    getFiltersFromQueryParams,
    getFilterGroupsFromQueryParams,
  };
};
