import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { useChildRecordFiltersAndRecordFilterGroups } from '@/object-record/advanced-filter/hooks/useChildRecordFiltersAndRecordFilterGroups';
import { rootLevelRecordFilterGroupComponentSelector } from '@/object-record/advanced-filter/states/rootLevelRecordFilterGroupComponentSelector';
import { useSetRecordFilterUsedInAdvancedFilterDropdownRow } from '@/object-record/advanced-filter/hooks/useSetRecordFilterUsedInAdvancedFilterDropdownRow';
import { useUpsertRecordFilterGroup } from '@/object-record/record-filter-group/hooks/useUpsertRecordFilterGroup';
import { useUpsertRecordFilter } from '@/object-record/record-filter/hooks/useUpsertRecordFilter';
import { buildDisconnectedRecordFilter } from '@/side-panel/pages/page-layout/utils/buildDisconnectedRecordFilter';
import { useSetDashboardFilterBinding } from '@/side-panel/pages/page-layout/hooks/useSetDashboardFilterBinding';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { RecordFilterGroupLogicalOperator } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

export const useDisconnectDashboardFilter = () => {
  const rootRecordFilterGroup = useAtomComponentSelectorValue(
    rootLevelRecordFilterGroupComponentSelector,
  );
  const { lastChildPosition } = useChildRecordFiltersAndRecordFilterGroups({
    recordFilterGroupId: rootRecordFilterGroup?.id,
  });
  const { upsertRecordFilterGroup } = useUpsertRecordFilterGroup();
  const { upsertRecordFilter } = useUpsertRecordFilter();
  const { setRecordFilterUsedInAdvancedFilterDropdownRow } =
    useSetRecordFilterUsedInAdvancedFilterDropdownRow();
  const { setDashboardFilterBinding } = useSetDashboardFilterBinding();

  const disconnectDashboardFilter = ({
    filterId,
    fieldMetadataItem,
  }: {
    filterId: string;
    fieldMetadataItem: Pick<FieldMetadataItem, 'id' | 'label' | 'type'>;
  }) => {
    const isDisconnected = setDashboardFilterBinding({
      filterId,
      fieldMetadataId: null,
    });

    if (!isDisconnected) {
      return;
    }

    const recordFilterGroupId = rootRecordFilterGroup?.id ?? v4();

    if (!isDefined(rootRecordFilterGroup)) {
      upsertRecordFilterGroup({
        id: recordFilterGroupId,
        logicalOperator: RecordFilterGroupLogicalOperator.AND,
      });
    }

    const newRecordFilter = buildDisconnectedRecordFilter({
      fieldMetadataItem,
      recordFilterGroupId,
      positionInRecordFilterGroup: lastChildPosition + 1,
    });

    upsertRecordFilter(newRecordFilter);
    setRecordFilterUsedInAdvancedFilterDropdownRow(newRecordFilter);
  };

  return { disconnectDashboardFilter };
};
