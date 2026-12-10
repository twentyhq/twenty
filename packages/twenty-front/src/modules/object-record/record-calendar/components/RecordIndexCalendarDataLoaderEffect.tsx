import { useRecordCalendarGroupByRecords } from '@/object-record/record-calendar/hooks/useRecordCalendarGroupByRecords';
import { RecordCalendarComponentInstanceContext } from '@/object-record/record-calendar/states/contexts/RecordCalendarComponentInstanceContext';
import { hasInitializedRecordCalendarSelectedDateComponentState } from '@/object-record/record-calendar/states/hasInitializedRecordCalendarSelectedDateComponentState';
import { recordCalendarDayToFetchMoreComponentState } from '@/object-record/record-calendar/states/recordCalendarDayToFetchMoreComponentState';
import { recordCalendarRecordCountByDayComponentState } from '@/object-record/record-calendar/states/recordCalendarRecordCountByDayComponentState';
import { recordCalendarSelectedDateComponentState } from '@/object-record/record-calendar/states/recordCalendarSelectedDateComponentState';
import { getRecordCalendarRecordCountByDay } from '@/object-record/record-calendar/utils/getRecordCalendarRecordCountByDay';
import { recordIndexRecordIdsByGroupComponentFamilyState } from '@/object-record/record-index/states/recordIndexRecordIdsByGroupComponentFamilyState';
import { NO_RECORD_GROUP_FAMILY_KEY } from '@/object-record/record-index/states/selectors/recordIndexAllRecordIdsComponentSelector';
import { useUpsertRecordsInStore } from '@/object-record/record-store/hooks/useUpsertRecordsInStore';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { useAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useSetAtomComponentFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentFamilyState';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useLingui } from '@lingui/react/macro';
import { useEffect } from 'react';
import { Temporal } from 'temporal-polyfill';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

export const RecordIndexCalendarDataLoaderEffect = () => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();

  const recordCalendarId = useAvailableComponentInstanceIdOrThrow(
    RecordCalendarComponentInstanceContext,
  );

  const recordCalendarSelectedDate = useAtomComponentStateValue(
    recordCalendarSelectedDateComponentState,
    recordCalendarId,
  );

  const { upsertRecordsInStore } = useUpsertRecordsInStore();

  const setRecordIndexRecordIdsByGroup = useSetAtomComponentFamilyState(
    recordIndexRecordIdsByGroupComponentFamilyState,
    NO_RECORD_GROUP_FAMILY_KEY,
    recordCalendarId,
  );

  const setRecordCalendarRecordCountByDay = useSetAtomComponentState(
    recordCalendarRecordCountByDayComponentState,
    recordCalendarId,
  );

  const [recordCalendarDayToFetchMore, setRecordCalendarDayToFetchMore] =
    useAtomComponentState(
      recordCalendarDayToFetchMoreComponentState,
      recordCalendarId,
    );

  const { records, groupByResults, fetchMoreDayRecords } =
    useRecordCalendarGroupByRecords(recordCalendarSelectedDate);

  const hasInitializedRecordCalendarSelectedDate = useAtomComponentStateValue(
    hasInitializedRecordCalendarSelectedDateComponentState,
    recordCalendarId,
  );

  useEffect(() => {
    if (!hasInitializedRecordCalendarSelectedDate) {
      return;
    }

    upsertRecordsInStore({ partialRecords: records });
    const recordIds = records.map((record) => record.id);
    setRecordIndexRecordIdsByGroup(recordIds);
    setRecordCalendarRecordCountByDay(
      getRecordCalendarRecordCountByDay(groupByResults ?? []),
    );
  }, [
    hasInitializedRecordCalendarSelectedDate,
    records,
    groupByResults,
    setRecordIndexRecordIdsByGroup,
    setRecordCalendarRecordCountByDay,
    upsertRecordsInStore,
  ]);

  useEffect(() => {
    if (!isDefined(recordCalendarDayToFetchMore)) {
      return;
    }

    setRecordCalendarDayToFetchMore(null);

    const dayGroup = groupByResults?.find(
      (group) =>
        group.groupByDimensionValues?.[0] === recordCalendarDayToFetchMore,
    );

    if (!isDefined(dayGroup)) {
      return;
    }

    fetchMoreDayRecords({
      day: Temporal.PlainDate.from(recordCalendarDayToFetchMore),
      loadedRecordIds: dayGroup.edges.map((edge) => edge.node.id),
    }).catch(() =>
      enqueueToast({ status: 'error', children: t`Failed to load records` }),
    );
  }, [
    recordCalendarDayToFetchMore,
    setRecordCalendarDayToFetchMore,
    groupByResults,
    fetchMoreDayRecords,
    enqueueToast,
    t,
  ]);

  return <></>;
};
