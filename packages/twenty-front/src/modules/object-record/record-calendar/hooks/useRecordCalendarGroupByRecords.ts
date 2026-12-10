import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { hasObjectMetadataItemPositionField } from '@/object-metadata/utils/hasObjectMetadataItemPositionField';
import { getRecordsFromRecordConnection } from '@/object-record/cache/utils/getRecordsFromRecordConnection';
import { useGroupByRecordsQuery } from '@/object-record/hooks/useGroupByRecordsQuery';
import { useRecordCalendarContextOrThrow } from '@/object-record/record-calendar/contexts/RecordCalendarContext';
import { useRecordCalendarQueryDateRangeFilter } from '@/object-record/record-calendar/hooks/useRecordCalendarQueryDateRangeFilter';
import { type RecordCalendarGroupByResult } from '@/object-record/record-calendar/types/RecordCalendarGroupByResult';
import { getRecordCalendarDayRemainingRecordsFilter } from '@/object-record/record-calendar/utils/getRecordCalendarDayRemainingRecordsFilter';
import { mergeRecordCalendarGroupByPage } from '@/object-record/record-calendar/utils/mergeRecordCalendarGroupByPage';
import { useRelevantRecordsGqlFields } from '@/object-record/record-field/hooks/useRelevantRecordsGqlFields';
import { recordIndexCalendarFieldMetadataIdComponentState } from '@/object-record/record-index/states/recordIndexCalendarFieldMetadataIdComponentState';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { buildGroupByFieldObject } from '@/page-layout/widgets/graph/utils/buildGroupByFieldObject';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { useQuery } from '@apollo/client/react';
import { useCallback, useMemo } from 'react';
import { type Temporal } from 'temporal-polyfill';
import {
  ObjectRecordGroupByDateGranularity,
  type RecordGqlOperationOrderBy,
} from 'twenty-shared/types';
import { combineFilters, isDefined } from 'twenty-shared/utils';
import { FieldMetadataType } from '~/generated-metadata/graphql';

export const useRecordCalendarGroupByRecords = (
  selectedDate: Temporal.PlainDate,
) => {
  const { objectMetadataItem } = useRecordCalendarContextOrThrow();

  const { userTimezone } = useUserTimezone();

  const recordIndexCalendarFieldMetadataId = useAtomComponentStateValue(
    recordIndexCalendarFieldMetadataIdComponentState,
  );

  const recordGqlFields = useRelevantRecordsGqlFields({
    objectMetadataItem,
    additionalFieldMetadataIds: [recordIndexCalendarFieldMetadataId],
  });

  const { dateRangeFilter } =
    useRecordCalendarQueryDateRangeFilter(selectedDate);

  const calendarFieldMetadataItem = objectMetadataItem.fields.find(
    (field) => field.id === recordIndexCalendarFieldMetadataId,
  );

  const groupBy = !isDefined(calendarFieldMetadataItem)
    ? []
    : [
        buildGroupByFieldObject({
          field: calendarFieldMetadataItem,
          dateGranularity: ObjectRecordGroupByDateGranularity.DAY,
          timeZone: userTimezone,
        }),
      ];

  const orderByForRecords: RecordGqlOperationOrderBy | undefined =
    !objectMetadataItem.isRemote &&
    hasObjectMetadataItemPositionField(objectMetadataItem)
      ? [
          {
            position: 'AscNullsFirst',
          },
        ]
      : undefined;

  const { groupByRecordsQuery } = useGroupByRecordsQuery({
    objectNameSingular: objectMetadataItem.nameSingular,
    recordGqlFields,
    computeReferences: false,
  });

  const apolloCoreClient = useApolloCoreClient();

  const { data, loading, error, fetchMore } = useQuery<
    Record<string, RecordCalendarGroupByResult[]>
  >(groupByRecordsQuery, {
    client: apolloCoreClient,
    skip:
      !isDefined(calendarFieldMetadataItem) ||
      groupBy.length === 0 ||
      Object.keys(dateRangeFilter).length === 0,
    fetchPolicy: 'cache-and-network',
    variables: {
      groupBy,
      filter: dateRangeFilter,
      orderByForRecords,
    },
  });

  const queryResultFieldName = `${objectMetadataItem.namePlural}GroupBy`;

  const groupByResults = data?.[queryResultFieldName];

  const fetchMoreDayRecords = useCallback(
    async ({
      day,
      loadedRecordIds,
    }: {
      day: Temporal.PlainDate;
      loadedRecordIds: string[];
    }) => {
      if (!isDefined(calendarFieldMetadataItem)) {
        return;
      }

      await fetchMore({
        variables: {
          filter: combineFilters([
            dateRangeFilter,
            getRecordCalendarDayRemainingRecordsFilter({
              calendarFieldName: calendarFieldMetadataItem.name,
              isDateTimeField:
                calendarFieldMetadataItem.type === FieldMetadataType.DATE_TIME,
              day,
              timeZone: userTimezone,
              loadedRecordIds,
            }),
          ]),
        },
        updateQuery: (previousData, { fetchMoreResult }) => ({
          ...previousData,
          [queryResultFieldName]: mergeRecordCalendarGroupByPage({
            loadedGroups: previousData[queryResultFieldName] ?? [],
            pageGroups: fetchMoreResult[queryResultFieldName] ?? [],
          }),
        }),
      });
    },
    [
      calendarFieldMetadataItem,
      dateRangeFilter,
      fetchMore,
      queryResultFieldName,
      userTimezone,
    ],
  );

  const records: ObjectRecord[] = useMemo(() => {
    if (!isDefined(groupByResults)) {
      return [];
    }

    const allRecords = groupByResults.flatMap((group) =>
      getRecordsFromRecordConnection<ObjectRecord>({
        recordConnection: group,
      }),
    );

    const uniqueRecordsMap = new Map<string, ObjectRecord>();
    allRecords.forEach((record: ObjectRecord) => {
      if (!uniqueRecordsMap.has(record.id)) {
        uniqueRecordsMap.set(record.id, record);
      }
    });

    return Array.from(uniqueRecordsMap.values());
  }, [groupByResults]);

  const groupByDimensionValues = useMemo(
    () =>
      !isDefined(groupByResults)
        ? []
        : groupByResults.flatMap((group) => group.groupByDimensionValues || []),
    [groupByResults],
  );

  return {
    records,
    groupByDimensionValues,
    groupByResults,
    fetchMoreDayRecords,
    loading,
    error,
    calendarFieldMetadataItem,
  };
};
