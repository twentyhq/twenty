import { ObjectFilterDropdownOperandSelect } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownOperandSelect';
import { DATE_FILTER_TYPES } from '@/object-record/object-filter-dropdown/constants/DateFilterTypes';
import { useApplyObjectFilterDropdownOperand } from '@/object-record/object-filter-dropdown/hooks/useApplyObjectFilterDropdownOperand';
import { filterValueFieldMetadataItemUsedInDropdownComponentSelector } from '@/object-record/object-filter-dropdown/states/filterValueFieldMetadataItemUsedInDropdownComponentSelector';
import { selectedOperandInDropdownComponentState } from '@/object-record/object-filter-dropdown/states/selectedOperandInDropdownComponentState';
import { subFieldNameUsedInDropdownComponentState } from '@/object-record/object-filter-dropdown/states/subFieldNameUsedInDropdownComponentState';
import { getRecordFilterOperands } from '@/object-record/record-filter/utils/getRecordFilterOperands';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { ObjectFilterDropdownComponentInstanceContext } from '@/object-record/object-filter-dropdown/states/contexts/ObjectFilterDropdownComponentInstanceContext';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { getFilterTypeFromFieldType, isDefined } from 'twenty-shared/utils';

export const ObjectFilterDropdownInnerSelectOperandDropdown = () => {
  const objectFilterDropdownComponentInstanceId =
    useAvailableComponentInstanceIdOrThrow(
      ObjectFilterDropdownComponentInstanceContext,
    );
  const dropdownId = `${objectFilterDropdownComponentInstanceId}-inner-select-operand`;
  const selectedOperandInDropdown = useAtomComponentStateValue(
    selectedOperandInDropdownComponentState,
  );

  const effectiveFieldMetadataItem = useAtomComponentSelectorValue(
    filterValueFieldMetadataItemUsedInDropdownComponentSelector,
  );

  const subFieldNameUsedInDropdown = useAtomComponentStateValue(
    subFieldNameUsedInDropdownComponentState,
  );

  const operandsForFilterType = isDefined(effectiveFieldMetadataItem)
    ? getRecordFilterOperands({
        filterType: getFilterTypeFromFieldType(effectiveFieldMetadataItem.type),
        subFieldName: subFieldNameUsedInDropdown,
      })
    : [];

  const { applyObjectFilterDropdownOperand } =
    useApplyObjectFilterDropdownOperand();

  if (
    !isDefined(selectedOperandInDropdown) ||
    !isDefined(effectiveFieldMetadataItem)
  ) {
    return null;
  }

  const filterType = getFilterTypeFromFieldType(
    effectiveFieldMetadataItem.type,
  );

  return (
    <ObjectFilterDropdownOperandSelect
      dropdownId={dropdownId}
      operand={selectedOperandInDropdown}
      operands={operandsForFilterType}
      isDateFilter={DATE_FILTER_TYPES.includes(filterType)}
      onChange={applyObjectFilterDropdownOperand}
    />
  );
};
