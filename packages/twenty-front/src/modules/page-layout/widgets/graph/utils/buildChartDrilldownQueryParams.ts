import { attachUngroupedRecordFiltersToRootRecordFilterGroup } from '@/object-record/record-filter-group/utils/attachUngroupedRecordFiltersToRootRecordFilterGroup';
import { findChartGroupByFieldMetadataItem } from '@/page-layout/widgets/graph/utils/findChartGroupByFieldMetadataItem';
import { type BuildChartDrilldownQueryParamsInput } from '@/page-layout/widgets/graph/types/BuildChartDrilldownQueryParamsInput';
import { buildFilterFromChartBucket } from '@/page-layout/widgets/graph/utils/buildFilterFromChartBucket';
import { buildFilterQueryParams } from '@/page-layout/widgets/graph/utils/buildFilterQueryParams';
import { buildSortsFromChartConfig } from '@/page-layout/widgets/graph/utils/buildSortsFromChartConfig';
import { getStricterDateFilterValue } from '@/page-layout/widgets/graph/utils/getStricterDateFilterValue';
import { normalizeChartConfigurationFields } from '@/page-layout/widgets/graph/utils/normalizeChartConfigurationFields';
import { sanitizeChartRecordFilters } from '@/side-panel/pages/page-layout/utils/sanitizeChartRecordFilters';
import { isDefined } from 'twenty-shared/utils';

export const buildChartDrilldownQueryParams = ({
  objectMetadataItem,
  fieldMetadataItemByIdMap,
  configuration,
  dashboardRecordFilters = [],
  clickedData,
  viewId,
  timezone,
  firstDayOfTheWeek,
}: BuildChartDrilldownQueryParamsInput): URLSearchParams => {
  const drilldownQueryParams = new URLSearchParams();

  const chartRecordFilters = isDefined(configuration.filter)
    ? sanitizeChartRecordFilters({
        chartFilters: configuration.filter,
        fieldMetadataItems: objectMetadataItem.fields,
      })
    : undefined;

  const { recordFilters, recordFilterGroups } =
    attachUngroupedRecordFiltersToRootRecordFilterGroup({
      recordFilters: [
        ...(chartRecordFilters?.recordFilters ?? []),
        ...dashboardRecordFilters,
      ],
      recordFilterGroups: chartRecordFilters?.recordFilterGroups ?? [],
    });

  buildFilterQueryParams({
    recordFilters,
    recordFilterGroups,
    objectMetadataItem,
    fieldMetadataItemByIdMap,
  }).forEach((value, key) => {
    drilldownQueryParams.append(key, value);
  });

  const { groupByFieldMetadataId, dateGranularity, groupBySubFieldName } =
    normalizeChartConfigurationFields(configuration);

  const primaryField = isDefined(groupByFieldMetadataId)
    ? findChartGroupByFieldMetadataItem({
        fieldMetadataItems: objectMetadataItem.fields,
        groupByFieldMetadataId,
      })
    : undefined;

  if (isDefined(primaryField)) {
    const primaryFilters = buildFilterFromChartBucket({
      fieldMetadataItem: primaryField,
      bucketRawValue: clickedData.primaryBucketRawValue,
      dateGranularity,
      subFieldName: groupBySubFieldName,
      timezone,
      firstDayOfTheWeek,
    });

    primaryFilters.forEach(({ fieldName, operand, value }) => {
      const filterQueryParamKey = `filter[${fieldName}][${operand}]`;
      // Set when dashboard filters cannot join an OR root group with child groups
      const dashboardFilterValue =
        drilldownQueryParams.get(filterQueryParamKey);

      drilldownQueryParams.set(
        filterQueryParamKey,
        isDefined(dashboardFilterValue)
          ? getStricterDateFilterValue({
              operand,
              currentValue: dashboardFilterValue,
              nextValue: value,
            })
          : value,
      );
    });
  }

  const sorts = buildSortsFromChartConfig({
    configuration,
    objectMetadataItem,
  });

  sorts.forEach((sort) => {
    drilldownQueryParams.append(`sort[${sort.fieldName}]`, sort.direction);
  });

  if (isDefined(viewId)) {
    drilldownQueryParams.set('viewId', viewId);
  }

  return drilldownQueryParams;
};
