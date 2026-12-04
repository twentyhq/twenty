import { ObjectFilterDropdownDateFilterInput } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownDateFilterInput';
import { useApplyObjectFilterDropdownFilterValue } from '@/object-record/object-filter-dropdown/hooks/useApplyObjectFilterDropdownFilterValue';
import { objectFilterDropdownCurrentRecordFilterComponentState } from '@/object-record/object-filter-dropdown/states/objectFilterDropdownCurrentRecordFilterComponentState';
import { ObjectFilterDropdownNumberInput } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownNumberInput';
import { ObjectFilterDropdownOptionSelect } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownOptionSelect';
import { ObjectFilterDropdownRatingInput } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownRatingInput';
import { ObjectFilterDropdownRecordSelect } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownRecordSelect';
import { ObjectFilterDropdownSearchInput } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownSearchInput';
import { DropdownMenuSeparator } from '@/ui/layout/dropdown/components/DropdownMenuSeparator';
import { ViewFilterOperand } from 'twenty-shared/types';

import { ObjectFilterDropdownBooleanSelect } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownBooleanSelect';
import { ObjectFilterDropdownInnerSelectOperandDropdown } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownInnerSelectOperandDropdown';
import { ObjectFilterDropdownTextInput } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownTextInput';
import { NUMBER_FILTER_TYPES } from '@/object-record/object-filter-dropdown/constants/NumberFilterTypes';
import { TEXT_FILTER_TYPES } from '@/object-record/object-filter-dropdown/constants/TextFilterTypes';
import { filterValueFieldMetadataItemUsedInDropdownComponentSelector } from '@/object-record/object-filter-dropdown/states/filterValueFieldMetadataItemUsedInDropdownComponentSelector';
import { selectedOperandInDropdownComponentState } from '@/object-record/object-filter-dropdown/states/selectedOperandInDropdownComponentState';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { getFilterTypeFromFieldType, isDefined } from 'twenty-shared/utils';

type ObjectFilterDropdownFilterInputProps = {
  filterDropdownId: string;
  recordFilterId?: string;
};

type ObjectFilterDropdownRecordDateFilterInputProps = {
  dropdownId: string;
  filterType: 'DATE' | 'DATE_TIME';
  operand: ViewFilterOperand | null | undefined;
};

const ObjectFilterDropdownRecordDateFilterInput = ({
  dropdownId,
  filterType,
  operand,
}: ObjectFilterDropdownRecordDateFilterInputProps) => {
  const objectFilterDropdownCurrentRecordFilter = useAtomComponentStateValue(
    objectFilterDropdownCurrentRecordFilterComponentState,
  );
  const { applyObjectFilterDropdownFilterValue } =
    useApplyObjectFilterDropdownFilterValue();

  return (
    <ObjectFilterDropdownDateFilterInput
      dropdownId={dropdownId}
      filterType={filterType}
      operand={operand}
      operandSelect={<ObjectFilterDropdownInnerSelectOperandDropdown />}
      filter={objectFilterDropdownCurrentRecordFilter}
      onChange={applyObjectFilterDropdownFilterValue}
    />
  );
};

export const ObjectFilterDropdownFilterInput = ({
  filterDropdownId,
  recordFilterId,
}: ObjectFilterDropdownFilterInputProps) => {
  const filterValueFieldMetadataItem = useAtomComponentSelectorValue(
    filterValueFieldMetadataItemUsedInDropdownComponentSelector,
  );

  const selectedOperandInDropdown = useAtomComponentStateValue(
    selectedOperandInDropdownComponentState,
  );

  const isOperandWithFilterValue =
    selectedOperandInDropdown &&
    [
      ViewFilterOperand.IS,
      ViewFilterOperand.IS_NOT_NULL,
      ViewFilterOperand.IS_NOT,
      ViewFilterOperand.LESS_THAN_OR_EQUAL,
      ViewFilterOperand.GREATER_THAN_OR_EQUAL,
      ViewFilterOperand.IS_BEFORE,
      ViewFilterOperand.IS_AFTER,
      ViewFilterOperand.IS_BETWEEN,
      ViewFilterOperand.CONTAINS,
      ViewFilterOperand.DOES_NOT_CONTAIN,
      ViewFilterOperand.IS_RELATIVE,
    ].includes(selectedOperandInDropdown);

  if (!isDefined(filterValueFieldMetadataItem)) {
    return null;
  }

  const filterType = getFilterTypeFromFieldType(
    filterValueFieldMetadataItem.type,
  );

  if (filterType === 'DATE' || filterType === 'DATE_TIME') {
    return (
      <ObjectFilterDropdownRecordDateFilterInput
        dropdownId={filterDropdownId}
        filterType={filterType}
        operand={selectedOperandInDropdown}
      />
    );
  }

  if (!isOperandWithFilterValue) {
    return <ObjectFilterDropdownInnerSelectOperandDropdown />;
  }

  return (
    <>
      <ObjectFilterDropdownInnerSelectOperandDropdown />
      <DropdownMenuSeparator />
      {TEXT_FILTER_TYPES.includes(filterType) && (
        <ObjectFilterDropdownTextInput filterDropdownId={filterDropdownId} />
      )}
      {NUMBER_FILTER_TYPES.includes(filterType) && (
        <ObjectFilterDropdownNumberInput filterDropdownId={filterDropdownId} />
      )}
      {filterType === 'RATING' && <ObjectFilterDropdownRatingInput />}
      {filterType === 'RELATION' && (
        <>
          <ObjectFilterDropdownSearchInput />
          <DropdownMenuSeparator />
          <ObjectFilterDropdownRecordSelect
            recordFilterId={recordFilterId}
            dropdownId={filterDropdownId}
          />
        </>
      )}
      {filterType === 'ACTOR' && (
        <ObjectFilterDropdownTextInput filterDropdownId={filterDropdownId} />
      )}
      {filterType === 'ADDRESS' && (
        <ObjectFilterDropdownTextInput filterDropdownId={filterDropdownId} />
      )}
      {filterType === 'CURRENCY' && (
        <ObjectFilterDropdownNumberInput filterDropdownId={filterDropdownId} />
      )}
      {['SELECT', 'MULTI_SELECT'].includes(filterType) && (
        <>
          <ObjectFilterDropdownSearchInput />
          <DropdownMenuSeparator />
          <ObjectFilterDropdownOptionSelect focusId={filterDropdownId} />
        </>
      )}
      {filterType === 'BOOLEAN' && <ObjectFilterDropdownBooleanSelect />}
    </>
  );
};
