import { useDisplayedRecordGroupIds } from '@/object-record/record-group/hooks/useDisplayedRecordGroupIds';
import { RecordGroupContext } from '@/object-record/record-group/states/context/RecordGroupContext';
import { recordGroupIdsComponentState } from '@/object-record/record-group/states/recordGroupIdsComponentState';
import { RecordTableRecordGroupBodyEffect } from '@/object-record/record-table/record-table-body/components/RecordTableRecordGroupBodyEffect';
import { RecordTableRecordGroupSSEReconnectEffect } from '@/object-record/record-table/record-table-body/components/RecordTableRecordGroupSSEReconnectEffect';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';

export const RecordTableRecordGroupBodyEffects = () => {
  const recordGroupIds = useAtomComponentStateValue(
    recordGroupIdsComponentState,
  );

  const { displayedRecordGroupIds } =
    useDisplayedRecordGroupIds(recordGroupIds);

  return displayedRecordGroupIds.map((recordGroupId) => (
    <RecordGroupContext.Provider key={recordGroupId} value={{ recordGroupId }}>
      <RecordTableRecordGroupBodyEffect />
      <RecordTableRecordGroupSSEReconnectEffect />
    </RecordGroupContext.Provider>
  ));
};
