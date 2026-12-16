import { findChartGroupByFieldMetadataItem } from '@/page-layout/widgets/graph/utils/findChartGroupByFieldMetadataItem';
import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { useObjectMetadataItemById } from '@/object-metadata/hooks/useObjectMetadataItemById';
import { useAggregateRecords } from '@/object-record/hooks/useAggregateRecords';
import { transformAggregateRawValueIntoAggregateDisplayValue } from '@/object-record/record-aggregate/utils/transformAggregateRawValueIntoAggregateDisplayValue';
import { getAggregateOperationLabel } from '@/object-record/record-board/record-board-column/utils/getAggregateOperationLabel';
import { type PersistedRecordFilter } from '@/object-record/record-filter/types/PersistedRecordFilter';
import { AggregateOperations } from '@/object-record/record-table/constants/AggregateOperations';
import { convertAggregateOperationToExtendedAggregateOperation } from '@/object-record/utils/convertAggregateOperationToExtendedAggregateOperation';
import { CHART_NUMBER_FORMAT_DEFAULT } from '@/page-layout/widgets/graph/constants/ChartNumberFormatDefault';
import { useGraphWidgetQueryCommon } from '@/page-layout/widgets/graph/hooks/useGraphWidgetQueryCommon';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { UserContext } from '@/users/contexts/UserContext';
import { useContext, useMemo } from 'react';
import { FIELD_FOR_TOTAL_COUNT_AGGREGATE_OPERATION } from 'twenty-shared/constants';
import { findById, isDefined } from 'twenty-shared/utils';
import { type PieChartConfiguration } from '~/generated-metadata/graphql';
import { dateLocaleState } from '@/localization/states/dateLocaleState';
import { useLingui } from '@lingui/react/macro';

type UsePieChartCenterMetricDataProps = {
  objectMetadataItemId: string;
  configuration: PieChartConfiguration;
  skip: boolean;
  dashboardRecordFilters?: PersistedRecordFilter[];
};

type UsePieChartCenterMetricDataResult = {
  centerMetricValue: string | number | undefined;
  centerMetricLabel: string;
};

export const usePieChartCenterMetricData = ({
  objectMetadataItemId,
  configuration,
  skip,
  dashboardRecordFilters,
}: UsePieChartCenterMetricDataProps): UsePieChartCenterMetricDataResult => {
  const { t } = useLingui();
  const { objectMetadataItem } = useObjectMetadataItemById({
    objectId: objectMetadataItemId,
  });

  const { gqlOperationFilter, aggregateField } = useGraphWidgetQueryCommon({
    objectMetadataItemId,
    configuration,
    dashboardRecordFilters,
  });

  const groupByFieldName = findChartGroupByFieldMetadataItem({
    fieldMetadataItems: objectMetadataItem.fields,
    groupByFieldMetadataId: configuration.groupByFieldMetadataId,
  })?.name;

  const centerMetricFilter = useMemo(() => {
    if (!configuration.hideEmptyCategory || !isDefined(groupByFieldName)) {
      return gqlOperationFilter;
    }

    const notNullFilter = { [groupByFieldName]: { is: 'NOT_NULL' as const } };

    return isDefined(gqlOperationFilter)
      ? { and: [gqlOperationFilter, notNullFilter] }
      : notNullFilter;
  }, [gqlOperationFilter, configuration.hideEmptyCategory, groupByFieldName]);

  const centerMetricAggregateOperation =
    configuration.aggregateOperation as AggregateOperations;

  const extendedAggregateOperation =
    convertAggregateOperationToExtendedAggregateOperation(
      centerMetricAggregateOperation,
      aggregateField.type,
    );

  const recordGqlFieldsAggregate = useMemo(
    () => ({
      [aggregateField.name]: [extendedAggregateOperation],
    }),
    [aggregateField.name, extendedAggregateOperation],
  );

  const { data: centerMetricData } = useAggregateRecords({
    objectNameSingular: objectMetadataItem.nameSingular,
    recordGqlFieldsAggregate,
    filter: centerMetricFilter,
    skip,
  });

  const { dateFormat, timeFormat, timeZone } = useContext(UserContext);
  const dateLocale = useAtomStateValue(dateLocaleState);
  const { numberFormat } = useNumberFormat();
  const chartNumberFormat =
    configuration.numberFormat ?? CHART_NUMBER_FORMAT_DEFAULT;

  const aggregateFieldMetadataItem = objectMetadataItem.readableFields.find(
    findById(configuration.aggregateFieldMetadataId),
  );

  const centerMetricLabel = useMemo(() => {
    const isCountOrSum =
      centerMetricAggregateOperation === AggregateOperations.SUM ||
      centerMetricAggregateOperation === AggregateOperations.COUNT ||
      centerMetricAggregateOperation === AggregateOperations.COUNT_EMPTY ||
      centerMetricAggregateOperation === AggregateOperations.COUNT_NOT_EMPTY ||
      centerMetricAggregateOperation ===
        AggregateOperations.COUNT_UNIQUE_VALUES ||
      centerMetricAggregateOperation === AggregateOperations.COUNT_TRUE ||
      centerMetricAggregateOperation === AggregateOperations.COUNT_FALSE;

    if (isCountOrSum) {
      return t`Total`;
    }

    const isPercentage =
      centerMetricAggregateOperation === AggregateOperations.PERCENTAGE_EMPTY ||
      centerMetricAggregateOperation ===
        AggregateOperations.PERCENTAGE_NOT_EMPTY;

    if (isPercentage) {
      return t`Percentage`;
    }

    return getAggregateOperationLabel(centerMetricAggregateOperation);
  }, [centerMetricAggregateOperation, t]);

  const centerMetricValue = useMemo(() => {
    if (!isDefined(aggregateFieldMetadataItem)) {
      const totalCountValue =
        centerMetricData?.[FIELD_FOR_TOTAL_COUNT_AGGREGATE_OPERATION]?.[
          AggregateOperations.COUNT
        ];

      if (!isDefined(totalCountValue)) {
        return totalCountValue;
      }

      return transformAggregateRawValueIntoAggregateDisplayValue({
        aggregateFieldMetadataItem,
        aggregateOperation: extendedAggregateOperation,
        aggregateRawValue: totalCountValue,
        dateFormat,
        localeCatalog: dateLocale.localeCatalog,
        timeFormat,
        timeZone,
        numberFormat,
        chartNumberFormat,
      });
    }

    const aggregateRawValue =
      centerMetricData?.[aggregateFieldMetadataItem.name]?.[
        centerMetricAggregateOperation
      ];

    return transformAggregateRawValueIntoAggregateDisplayValue({
      aggregateFieldMetadataItem,
      aggregateOperation: extendedAggregateOperation,
      aggregateRawValue,
      dateFormat,
      localeCatalog: dateLocale.localeCatalog,
      timeFormat,
      timeZone,
      numberFormat,
      chartNumberFormat,
    });
  }, [
    aggregateFieldMetadataItem,
    centerMetricData,
    centerMetricAggregateOperation,
    extendedAggregateOperation,
    dateFormat,
    dateLocale.localeCatalog,
    timeFormat,
    timeZone,
    numberFormat,
    chartNumberFormat,
  ]);

  return {
    centerMetricValue,
    centerMetricLabel,
  };
};
