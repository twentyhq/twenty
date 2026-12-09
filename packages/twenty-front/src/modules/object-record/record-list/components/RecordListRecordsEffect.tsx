import { useStore } from 'jotai';
import { useContext, useEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { RecordGroupContext } from '@/object-record/record-group/states/context/RecordGroupContext';
import { emptyRecordGroupByIdComponentFamilyState } from '@/object-record/record-group/states/emptyRecordGroupByIdComponentFamilyState';
import { recordIndexRecordIdsByGroupComponentFamilyState } from '@/object-record/record-index/states/recordIndexRecordIdsByGroupComponentFamilyState';
import { NO_RECORD_GROUP_FAMILY_KEY } from '@/object-record/record-index/states/selectors/recordIndexAllRecordIdsComponentSelector';
import { recordIndexSelectableRecordIdsComponentSelector } from '@/object-record/record-index/states/selectors/recordIndexSelectableRecordIdsComponentSelector';
import { hasUserSelectedAllRecordsComponentState } from '@/object-record/record-selection/states/hasUserSelectedAllRecordsComponentState';
import { isRecordSelectedComponentFamilyState } from '@/object-record/record-selection/states/isRecordSelectedComponentFamilyState';
import { useUpsertRecordsInStore } from '@/object-record/record-store/hooks/useUpsertRecordsInStore';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { useAtomComponentFamilyStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilyStateCallbackState';
import { useAtomComponentSelectorCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorCallbackState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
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

  const hasUserSelectedAllRecordsAtom = useAtomComponentStateCallbackState(
    hasUserSelectedAllRecordsComponentState,
  );

  const isRecordSelectedFamilyState = useAtomComponentFamilyStateCallbackState(
    isRecordSelectedComponentFamilyState,
  );

  const selectableRecordIdsAtom = useAtomComponentSelectorCallbackState(
    recordIndexSelectableRecordIdsComponentSelector,
  );

  useEffect(() => {
    upsertRecordsInStore({ partialRecords: records });

    if (loading || isDefined(error)) {
      return;
    }

    const recordIdsAtom =
      recordIndexRecordIdsByGroupFamilyState(recordGroupFamilyKey);
    const previousRecordIds = new Set(store.get(recordIdsAtom));
    const recordIds = records.map((record) => record.id);

    store.set(recordIdsAtom, recordIds);
    setEmptyRecordGroupById(records.length === 0);

    if (!store.get(hasUserSelectedAllRecordsAtom)) {
      return;
    }

    const selectableRecordIds = new Set(store.get(selectableRecordIdsAtom));

    for (const recordId of recordIds) {
      if (
        !previousRecordIds.has(recordId) &&
        selectableRecordIds.has(recordId)
      ) {
        store.set(isRecordSelectedFamilyState(recordId), true);
      }
    }
  }, [
    error,
    hasUserSelectedAllRecordsAtom,
    isRecordSelectedFamilyState,
    loading,
    recordGroupFamilyKey,
    recordIndexRecordIdsByGroupFamilyState,
    records,
    selectableRecordIdsAtom,
    setEmptyRecordGroupById,
    store,
    upsertRecordsInStore,
  ]);

  return null;
};
