import { useStore } from 'jotai';
import { useContext, useEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { RecordGroupContext } from '@/object-record/record-group/states/context/RecordGroupContext';
import { emptyRecordGroupByIdComponentFamilyState } from '@/object-record/record-group/states/emptyRecordGroupByIdComponentFamilyState';
import { recordIndexRecordIdsByGroupComponentFamilyState } from '@/object-record/record-index/states/recordIndexRecordIdsByGroupComponentFamilyState';
import { NO_RECORD_GROUP_FAMILY_KEY } from '@/object-record/record-index/states/selectors/recordIndexAllRecordIdsComponentSelector';
import { useSelectLoadedRecordsWhenAllSelected } from '@/object-record/record-selection/hooks/useSelectLoadedRecordsWhenAllSelected';
import { useUpsertRecordsInStore } from '@/object-record/record-store/hooks/useUpsertRecordsInStore';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { useAtomComponentFamilyStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilyStateCallbackState';
import { useSetAtomComponentFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentFamilyState';

type RecordListRecordsEffectProps = {
  records: ObjectRecord[];
  loading: boolean;
  error?: Error;
};

export const RecordListRecordsEffect = ({
  records,
  loading,
  error,
}: RecordListRecordsEffectProps) => {
  const { recordGroupId } = useContext(RecordGroupContext);
  const recordGroupFamilyKey = recordGroupId ?? NO_RECORD_GROUP_FAMILY_KEY;

  const store = useStore();

  const { upsertRecordsInStore } = useUpsertRecordsInStore();

  const recordIndexRecordIdsByGroupFamilyState =
    useAtomComponentFamilyStateCallbackState(
      recordIndexRecordIdsByGroupComponentFamilyState,
    );

  const setEmptyRecordGroupById = useSetAtomComponentFamilyState(
    emptyRecordGroupByIdComponentFamilyState,
    recordGroupFamilyKey,
  );

  const { selectLoadedRecordsWhenAllSelected } =
    useSelectLoadedRecordsWhenAllSelected();

  useEffect(() => {
    upsertRecordsInStore({ partialRecords: records });

    if (loading || isDefined(error)) {
      return;
    }

    const recordIndexRecordIdsByGroup =
      recordIndexRecordIdsByGroupFamilyState(recordGroupFamilyKey);
    const previouslyLoadedRecordIds = store.get(recordIndexRecordIdsByGroup);
    const loadedRecordIds = records.map((record) => record.id);

    store.set(recordIndexRecordIdsByGroup, loadedRecordIds);
    setEmptyRecordGroupById(records.length === 0);

    selectLoadedRecordsWhenAllSelected({
      previouslyLoadedRecordIds,
      loadedRecordIds,
      recordGroupId,
    });
  }, [
    error,
    loading,
    recordGroupFamilyKey,
    recordGroupId,
    recordIndexRecordIdsByGroupFamilyState,
    records,
    selectLoadedRecordsWhenAllSelected,
    setEmptyRecordGroupById,
    store,
    upsertRecordsInStore,
  ]);

  return null;
};
