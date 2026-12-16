import { flattenedFieldMetadataItemsSelector } from '@/object-metadata/states/flattenedFieldMetadataItemsSelector';
import { useChildRecordFiltersAndRecordFilterGroups } from '@/object-record/advanced-filter/hooks/useChildRecordFiltersAndRecordFilterGroups';
import { rootLevelRecordFilterGroupComponentSelector } from '@/object-record/advanced-filter/states/rootLevelRecordFilterGroupComponentSelector';
import { useSetRecordFilterUsedInAdvancedFilterDropdownRow } from '@/object-record/advanced-filter/hooks/useSetRecordFilterUsedInAdvancedFilterDropdownRow';
import { useUpsertRecordFilterGroup } from '@/object-record/record-filter-group/hooks/useUpsertRecordFilterGroup';
import { useUpsertRecordFilter } from '@/object-record/record-filter/hooks/useUpsertRecordFilter';
import { getRecordFilterTypeAndLabelFromFieldMetadata } from '@/object-record/record-filter/utils/getRecordFilterTypeAndLabelFromFieldMetadata';
import { type DashboardFilterBindingField } from '@/page-layout/dashboard-filters/types/DashboardFilterBindingField';
import { buildDisconnectedRecordFilter } from '@/side-panel/pages/page-layout/utils/buildDisconnectedRecordFilter';
import { useSetDashboardFilterBinding } from '@/side-panel/pages/page-layout/hooks/useSetDashboardFilterBinding';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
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
  const flattenedFieldMetadataItems = useAtomStateValue(
    flattenedFieldMetadataItemsSelector,
  );

  const disconnectDashboardFilter = ({
    filterId,
    bindingField,
  }: {
    filterId: string;
    bindingField: DashboardFilterBindingField;
  }) => {
    const fieldTypeAndLabel = getRecordFilterTypeAndLabelFromFieldMetadata({
      fieldMetadataId: bindingField.fieldMetadataId,
      relationTargetFieldMetadataId: bindingField.relationTargetFieldMetadataId,
      fieldMetadataItems: flattenedFieldMetadataItems,
    });

    if (!isDefined(fieldTypeAndLabel)) {
      return;
    }

    const isDisconnected = setDashboardFilterBinding({
      filterId,
      bindingField: null,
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
      bindingField,
      fieldTypeAndLabel,
      recordFilterGroupId,
      positionInRecordFilterGroup: lastChildPosition + 1,
    });

    upsertRecordFilter(newRecordFilter);
    setRecordFilterUsedInAdvancedFilterDropdownRow(newRecordFilter);
  };

  return { disconnectDashboardFilter };
};
