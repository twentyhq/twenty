import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { useAggregateRecords } from '@/object-record/hooks/useAggregateRecords';
import { transformAggregateRawValueIntoAggregateDisplayValue } from '@/object-record/record-aggregate/utils/transformAggregateRawValueIntoAggregateDisplayValue';
import { type PersistedRecordFilter } from '@/object-record/record-filter/types/PersistedRecordFilter';
import { AggregateOperations } from '@/object-record/record-table/constants/AggregateOperations';
import { getRecordAggregateDisplayLabel } from '@/object-record/record-index/utils/getRecordndexAggregateDisplayLabel';

import { convertAggregateOperationToExtendedAggregateOperation } from '@/object-record/utils/convertAggregateOperationToExtendedAggregateOperation';
import { buildRatioNumeratorFilter } from '@/page-layout/widgets/graph/graph-widget-aggregate-chart/utils/buildRatioNumeratorFilter';
import { computeRatioDisplayValue } from '@/page-layout/widgets/graph/graph-widget-aggregate-chart/utils/computeRatioDisplayValue';
import { useGraphWidgetQueryCommon } from '@/page-layout/widgets/graph/hooks/useGraphWidgetQueryCommon';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { UserContext } from '@/users/contexts/UserContext';
import { useContext } from 'react';
import { FIELD_FOR_TOTAL_COUNT_AGGREGATE_OPERATION } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { type AggregateChartConfiguration } from '~/generated-metadata/graphql';
import { dateLocaleState } from '@/localization/states/dateLocaleState';
import { useLingui } from '@lingui/react/macro';

export const useGraphWidgetAggregateQuery = ({
  objectMetadataItemId,
  configuration,
  dashboardRecordFilters,
}: {
  objectMetadataItemId: string;
  configuration: AggregateChartConfiguration;
  dashboardRecordFilters?: PersistedRecordFilter[];
}) => {
  const { t } = useLingui();
  const { objectMetadataItem, gqlOperationFilter, aggregateField } =
    useGraphWidgetQueryCommon({
      objectMetadataItemId,
      configuration,
      dashboardRecordFilters,
    });

  const aggregateOperation = configuration.aggregateOperation;
  const ratioConfig = configuration.ratioAggregateConfig;
  const isRatioQuery = isDefined(ratioConfig);

  const ratioField = isRatioQuery
    ? objectMetadataItem.fields.find(
        (field: { id: string }) => field.id === ratioConfig.fieldMetadataId,
      )
    : undefined;

  const ratioNumeratorFilter = buildRatioNumeratorFilter({
    ratioConfig,
    ratioField,
    baseFilter: gqlOperationFilter,
  });

  const extendedAggregateOperation =
    convertAggregateOperationToExtendedAggregateOperation(
      aggregateOperation,
      aggregateField.type,
    );

  const { data, loading, error } = useAggregateRecords({
    objectNameSingular: objectMetadataItem.nameSingular,
    recordGqlFieldsAggregate: {
      [aggregateField.name]: [extendedAggregateOperation],
    },
    filter: gqlOperationFilter,
    skip: isRatioQuery,
  });

  const {
    data: ratioNumeratorData,
    loading: ratioNumeratorLoading,
    error: ratioNumeratorError,
  } = useAggregateRecords({
    objectNameSingular: objectMetadataItem.nameSingular,
    recordGqlFieldsAggregate: {
      [FIELD_FOR_TOTAL_COUNT_AGGREGATE_OPERATION]: [AggregateOperations.COUNT],
    },
    filter: ratioNumeratorFilter,
    skip: !isRatioQuery,
  });

  const {
    data: ratioDenominatorData,
    loading: ratioDenominatorLoading,
    error: ratioDenominatorError,
  } = useAggregateRecords({
    objectNameSingular: objectMetadataItem.nameSingular,
    recordGqlFieldsAggregate: {
      [FIELD_FOR_TOTAL_COUNT_AGGREGATE_OPERATION]: [AggregateOperations.COUNT],
    },
    filter: gqlOperationFilter,
    skip: !isRatioQuery,
  });

  const { dateFormat, timeFormat, timeZone } = useContext(UserContext);
  const dateLocale = useAtomStateValue(dateLocaleState);
  const { numberFormat } = useNumberFormat();

  if (isRatioQuery) {
    const isRatioLoading = ratioNumeratorLoading || ratioDenominatorLoading;
    const hasRatioData =
      isDefined(ratioNumeratorData) && isDefined(ratioDenominatorData);

    if (isRatioLoading || !hasRatioData) {
      return {
        value: '-',
        label: t`Ratio`,
        loading: isRatioLoading,
        error: ratioNumeratorError ?? ratioDenominatorError,
      };
    }

    const numeratorCount =
      ratioNumeratorData[FIELD_FOR_TOTAL_COUNT_AGGREGATE_OPERATION]?.[
        AggregateOperations.COUNT
      ] ?? 0;

    const denominatorCount =
      ratioDenominatorData[FIELD_FOR_TOTAL_COUNT_AGGREGATE_OPERATION]?.[
        AggregateOperations.COUNT
      ] ?? 0;

    return {
      value: computeRatioDisplayValue({
        numeratorCount: Number(numeratorCount),
        denominatorCount: Number(denominatorCount),
      }),
      label: t`Ratio`,
      loading: false,
      error: ratioNumeratorError ?? ratioDenominatorError,
    };
  }

  const aggregateRawValue = data[aggregateField.name]?.[aggregateOperation];

  const aggregateDisplayLabel = getRecordAggregateDisplayLabel({
    aggregateFieldMetadataItem: aggregateField,
    aggregateOperation,
  });

  const aggregateDisplayValue =
    transformAggregateRawValueIntoAggregateDisplayValue({
      aggregateFieldMetadataItem: aggregateField,
      aggregateOperation: extendedAggregateOperation,
      aggregateRawValue: aggregateRawValue,
      dateFormat,
      localeCatalog: dateLocale.localeCatalog,
      timeFormat,
      timeZone,
      numberFormat,
      chartNumberFormat: configuration.numberFormat ?? undefined,
    });

  return {
    value: aggregateDisplayValue,
    label: aggregateDisplayLabel,
    loading,
    error,
  };
};
