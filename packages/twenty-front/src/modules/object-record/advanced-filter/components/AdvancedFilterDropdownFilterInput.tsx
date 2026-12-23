import { ObjectFilterDropdownActorSelect } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownActorSelect';
import { ObjectFilterDropdownOptionSelect } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownOptionSelect';
import { ObjectFilterDropdownRatingInput } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownRatingInput';
import { ObjectFilterDropdownRecordSelect } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownRecordSelect';
import { ObjectFilterDropdownSearchInput } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownSearchInput';
import { ObjectFilterDropdownSourceSelect } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownSourceSelect';
import { DropdownMenuSeparator } from '@/ui/layout/dropdown/components/DropdownMenuSeparator';

import { AdvancedFilterDropdownTextInput } from '@/object-record/advanced-filter/components/AdvancedFilterDropdownTextInput';
import { ObjectFilterDropdownCategorySelect } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownCategorySelect';
import { isFilterOnCategorySubField } from '@/object-record/object-filter-dropdown/utils/isFilterOnCategorySubField';
import { ObjectFilterDropdownBooleanSelect } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownBooleanSelect';
import { ObjectFilterDropdownCountrySelect } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownCountrySelect';
import { ObjectFilterDropdownCurrencySelect } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownCurrencySelect';
import { ObjectFilterDropdownDateRangeInput } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownDateRangeInput';
import { ObjectFilterDropdownDateInput } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownDateInput';
import { ObjectFilterDropdownDateTimeInput } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownDateTimeInput';
import { ObjectFilterDropdownTextInput } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownTextInput';
import { subFieldNameUsedInDropdownComponentState } from '@/object-record/object-filter-dropdown/states/subFieldNameUsedInDropdownComponentState';
import { isFilterOnActorSourceSubField } from '@/object-record/object-filter-dropdown/utils/isFilterOnActorSourceSubField';
import { isFilterOnActorWorkspaceMemberSubField } from '@/object-record/object-filter-dropdown/utils/isFilterOnActorWorkspaceMemberSubField';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { LegacyDropdownContent } from '@/ui/layout/dropdown/components/LegacyDropdownContent';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { FieldMetadataType, RecordFilterOperand } from 'twenty-shared/types';
import { isExpectedSubFieldName } from 'twenty-shared/utils';

type AdvancedFilterDropdownFilterInputProps = {
  filterDropdownId: string;
  recordFilter: RecordFilter;
};

export const AdvancedFilterDropdownFilterInput = ({
  filterDropdownId,
  recordFilter,
}: AdvancedFilterDropdownFilterInputProps) => {
  const subFieldNameUsedInDropdown = useAtomComponentStateValue(
    subFieldNameUsedInDropdownComponentState,
  );

  const filterType = recordFilter.type;

  const isActorSourceCompositeFilter = isFilterOnActorSourceSubField(
    subFieldNameUsedInDropdown,
  );

  const isActorWorkspaceMemberCompositeFilter =
    isFilterOnActorWorkspaceMemberSubField(subFieldNameUsedInDropdown);

  const isDateRangeFilter =
    (filterType === 'DATE' || filterType === 'DATE_TIME') &&
    recordFilter.operand === RecordFilterOperand.IS_BETWEEN;

  return (
    <>
      {filterType === 'ADDRESS' &&
        (subFieldNameUsedInDropdown === 'addressCountry' ? (
          <ObjectFilterDropdownCountrySelect />
        ) : (
          <AdvancedFilterDropdownTextInput recordFilter={recordFilter} />
        ))}
      {(filterType === 'PHONES' || filterType === 'EMAILS') &&
        isFilterOnCategorySubField(subFieldNameUsedInDropdown) && (
          <ObjectFilterDropdownCategorySelect />
        )}
      {filterType === 'RATING' && <ObjectFilterDropdownRatingInput />}
      {isDateRangeFilter && <ObjectFilterDropdownDateRangeInput />}
      {filterType === 'DATE_TIME' && !isDateRangeFilter && (
        <ObjectFilterDropdownDateTimeInput />
      )}
      {filterType === 'DATE' && !isDateRangeFilter && (
        <ObjectFilterDropdownDateInput />
      )}
      {filterType === 'RELATION' && (
        <LegacyDropdownContent
          widthInPixels={GenericDropdownContentWidth.ExtraLarge}
        >
          <ObjectFilterDropdownSearchInput />
          <DropdownMenuSeparator />
          <ObjectFilterDropdownRecordSelect
            recordFilterId={recordFilter.id}
            dropdownId={filterDropdownId}
          />
        </LegacyDropdownContent>
      )}
      {filterType === 'ACTOR' &&
        (isActorSourceCompositeFilter ? (
          <ObjectFilterDropdownSourceSelect dropdownId={filterDropdownId} />
        ) : isActorWorkspaceMemberCompositeFilter ? (
          <LegacyDropdownContent
            widthInPixels={GenericDropdownContentWidth.ExtraLarge}
          >
            <ObjectFilterDropdownSearchInput />
            <DropdownMenuSeparator />
            <ObjectFilterDropdownActorSelect dropdownId={filterDropdownId} />
          </LegacyDropdownContent>
        ) : (
          <ObjectFilterDropdownTextInput filterDropdownId={filterDropdownId} />
        ))}
      {['SELECT', 'MULTI_SELECT'].includes(filterType) && (
        <LegacyDropdownContent
          widthInPixels={GenericDropdownContentWidth.ExtraLarge}
        >
          <ObjectFilterDropdownSearchInput />
          <DropdownMenuSeparator />
          <ObjectFilterDropdownOptionSelect focusId={filterDropdownId} />
        </LegacyDropdownContent>
      )}
      {filterType === 'BOOLEAN' && <ObjectFilterDropdownBooleanSelect />}
      {filterType === 'CURRENCY' &&
        (isExpectedSubFieldName(
          FieldMetadataType.CURRENCY,
          'currencyCode',
          recordFilter.subFieldName,
        ) ? (
          <ObjectFilterDropdownCurrencySelect />
        ) : (
          <></>
        ))}
    </>
  );
};
