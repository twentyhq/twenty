import { useDisplayedRecordGroupIds } from '@/object-record/record-group/hooks/useDisplayedRecordGroupIds';
import { RecordGroupContext } from '@/object-record/record-group/states/context/RecordGroupContext';
import { visibleRecordGroupIdsIncludingEmptyComponentSelector } from '@/object-record/record-group/states/selectors/visibleRecordGroupIdsIncludingEmptyComponentSelector';
import { RecordIndexGroupAggregatesDataLoader } from '@/object-record/record-index/components/RecordIndexGroupAggregatesDataLoader';
import { RecordListRecordGroup } from '@/object-record/record-list/components/RecordListRecordGroup';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';

export const RecordListRecordGroupsBody = () => {
  // Outside tabs, empty groups stay mounted so they can reappear when records come back.
  const visibleRecordGroupIds = useAtomComponentSelectorValue(
    visibleRecordGroupIdsIncludingEmptyComponentSelector,
  );

  const { displayedRecordGroupIds } = useDisplayedRecordGroupIds(
    visibleRecordGroupIds,
  );

  return (
    <>
      {displayedRecordGroupIds.map((recordGroupId) => (
        <RecordGroupContext.Provider
          key={recordGroupId}
          value={{ recordGroupId }}
        >
          <RecordListRecordGroup />
        </RecordGroupContext.Provider>
      ))}
      <RecordIndexGroupAggregatesDataLoader />
    </>
  );
};
