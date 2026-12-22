import { ObjectFilterDropdownActorSelect } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownActorSelect';
import { ObjectFilterDropdownBooleanSelect } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownBooleanSelect';
import { ObjectFilterDropdownCountrySelect } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownCountrySelect';
import { ObjectFilterDropdownCurrencySelect } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownCurrencySelect';
import { ObjectFilterDropdownDateInput } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownDateInput';
import { ObjectFilterDropdownDateRangeInput } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownDateRangeInput';
import { ObjectFilterDropdownDateTimeInput } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownDateTimeInput';
import { ObjectFilterDropdownOptionSelect } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownOptionSelect';
import { ObjectFilterDropdownRatingInput } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownRatingInput';
import { ObjectFilterDropdownRecordSelect } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownRecordSelect';
import { ObjectFilterDropdownSearchInput } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownSearchInput';
import { ObjectFilterDropdownSourceSelect } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownSourceSelect';
import { filterValueFieldMetadataItemUsedInDropdownComponentSelector } from '@/object-record/object-filter-dropdown/states/filterValueFieldMetadataItemUsedInDropdownComponentSelector';
import { selectedOperandInDropdownComponentState } from '@/object-record/object-filter-dropdown/states/selectedOperandInDropdownComponentState';
import { subFieldNameUsedInDropdownComponentState } from '@/object-record/object-filter-dropdown/states/subFieldNameUsedInDropdownComponentState';
import { isFilterOnActorSourceSubField } from '@/object-record/object-filter-dropdown/utils/isFilterOnActorSourceSubField';
import { DropdownMenuSeparator } from '@/ui/layout/dropdown/components/DropdownMenuSeparator';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { ViewFilterOperand } from 'twenty-shared/types';
import { getFilterTypeFromFieldType, isDefined } from 'twenty-shared/utils';

type ObjectFilterDropdownFilterInputProps = {
  filterDropdownId: string;
  recordFilterId?: string;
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

  const subFieldNameUsedInDropdown = useAtomComponentStateValue(
    subFieldNameUsedInDropdownComponentState,
  );

  if (!isDefined(filterValueFieldMetadataItem)) {
    return null;
  }

  const filterType = getFilterTypeFromFieldType(
    filterValueFieldMetadataItem.type,
  );

  switch (filterType) {
    case 'DATE':
    case 'DATE_TIME':
      if (selectedOperandInDropdown === ViewFilterOperand.IS_BETWEEN) {
        return <ObjectFilterDropdownDateRangeInput />;
      }

      if (
        filterType === 'DATE' ||
        selectedOperandInDropdown === ViewFilterOperand.IS
      ) {
        return <ObjectFilterDropdownDateInput />;
      }

      return <ObjectFilterDropdownDateTimeInput />;
    case 'RATING':
      return <ObjectFilterDropdownRatingInput />;
    case 'RELATION':
      return (
        <>
          <ObjectFilterDropdownSearchInput />
          <DropdownMenuSeparator />
          <ObjectFilterDropdownRecordSelect
            recordFilterId={recordFilterId}
            dropdownId={filterDropdownId}
          />
        </>
      );
    case 'ACTOR':
      return isFilterOnActorSourceSubField(subFieldNameUsedInDropdown) ? (
        <ObjectFilterDropdownSourceSelect dropdownId={filterDropdownId} />
      ) : (
        <>
          <ObjectFilterDropdownSearchInput />
          <DropdownMenuSeparator />
          <ObjectFilterDropdownActorSelect dropdownId={filterDropdownId} />
        </>
      );
    case 'ADDRESS':
      return <ObjectFilterDropdownCountrySelect />;
    case 'CURRENCY':
      return <ObjectFilterDropdownCurrencySelect />;
    case 'SELECT':
    case 'MULTI_SELECT':
      return (
        <>
          <ObjectFilterDropdownSearchInput />
          <DropdownMenuSeparator />
          <ObjectFilterDropdownOptionSelect focusId={filterDropdownId} />
        </>
      );
    case 'BOOLEAN':
      return <ObjectFilterDropdownBooleanSelect />;
    default:
      return null;
  }
};
