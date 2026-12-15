import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { useChildRecordFiltersAndRecordFilterGroups } from '@/object-record/advanced-filter/hooks/useChildRecordFiltersAndRecordFilterGroups';
import { rootLevelRecordFilterGroupComponentSelector } from '@/object-record/advanced-filter/states/rootLevelRecordFilterGroupComponentSelector';
import { getDefaultAdvancedFilterOperand } from '@/object-record/advanced-filter/utils/getDefaultAdvancedFilterOperand';
import { useSetRecordFilterUsedInAdvancedFilterDropdownRow } from '@/object-record/advanced-filter/hooks/useSetRecordFilterUsedInAdvancedFilterDropdownRow';
import { useUpsertRecordFilterGroup } from '@/object-record/record-filter-group/hooks/useUpsertRecordFilterGroup';
import { useUpsertRecordFilter } from '@/object-record/record-filter/hooks/useUpsertRecordFilter';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { getDefaultSubFieldNameForCompositeFilterableFieldType } from '@/object-record/record-filter/utils/getDefaultSubFieldNameForCompositeFilterableFieldType';
import { useSetChartDashboardFilterBinding } from '@/side-panel/pages/page-layout/hooks/useSetChartDashboardFilterBinding';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { RecordFilterGroupLogicalOperator } from 'twenty-shared/types';
import { getFilterTypeFromFieldType, isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

export const useDisconnectChartDashboardFilter = () => {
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
  const { setChartDashboardFilterBinding } =
    useSetChartDashboardFilterBinding();

  const disconnectChartDashboardFilter = ({
    filterId,
    fieldMetadataItem,
  }: {
    filterId: string;
    fieldMetadataItem: Pick<FieldMetadataItem, 'id' | 'label' | 'type'>;
  }) => {
    const isDisconnected = setChartDashboardFilterBinding({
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

    const filterType = getFilterTypeFromFieldType(fieldMetadataItem.type);
    const subFieldName =
      getDefaultSubFieldNameForCompositeFilterableFieldType(filterType);

    const newRecordFilter: RecordFilter = {
      id: v4(),
      fieldMetadataId: fieldMetadataItem.id,
      type: filterType,
      operand: getDefaultAdvancedFilterOperand({ filterType, subFieldName }),
      value: '',
      displayValue: '',
      recordFilterGroupId,
      positionInRecordFilterGroup: lastChildPosition + 1,
      label: fieldMetadataItem.label,
      subFieldName,
    };

    upsertRecordFilter(newRecordFilter);
    setRecordFilterUsedInAdvancedFilterDropdownRow(newRecordFilter);
  };

  return { disconnectChartDashboardFilter };
};
