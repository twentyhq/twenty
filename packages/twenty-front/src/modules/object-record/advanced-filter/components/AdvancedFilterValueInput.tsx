import { AdvancedFilterDropdownFilterInput } from '@/object-record/advanced-filter/components/AdvancedFilterDropdownFilterInput';
import { AdvancedFilterDropdownTextInput } from '@/object-record/advanced-filter/components/AdvancedFilterDropdownTextInput';
import { AdvancedFilterValueInputDropdownButtonClickableSelect } from '@/object-record/advanced-filter/components/AdvancedFilterValueInputDropdownButtonClickableSelect';
import { DEFAULT_ADVANCED_FILTER_DROPDOWN_SIDE_OFFSET } from '@/object-record/advanced-filter/constants/DefaultAdvancedFilterDropdownSideOffset';
import { useSetRecordFilterUsedInAdvancedFilterDropdownRow } from '@/object-record/advanced-filter/hooks/useSetRecordFilterUsedInAdvancedFilterDropdownRow';
import { getAdvancedFilterObjectFilterDropdownComponentInstanceId } from '@/object-record/advanced-filter/utils/getAdvancedFilterObjectFilterDropdownComponentInstanceId';
import { shouldShowFilterTextInput } from '@/object-record/advanced-filter/utils/shouldShowFilterTextInput';
import { objectFilterDropdownSearchInputComponentState } from '@/object-record/object-filter-dropdown/states/objectFilterDropdownSearchInputComponentState';
import { subFieldNameUsedInDropdownComponentState } from '@/object-record/object-filter-dropdown/states/subFieldNameUsedInDropdownComponentState';
import { configurableViewFilterOperands } from '@/object-record/object-filter-dropdown/utils/configurableViewFilterOperands';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { getFilterValueDropdownContentWidth } from '@/object-record/object-filter-dropdown/utils/getFilterValueDropdownContentWidth';
import { getFilterValueDropdownType } from '@/object-record/object-filter-dropdown/utils/getFilterValueDropdownType';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';

import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { isDefined } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';

const StyledValueDropdownContainer = styled.div`
  flex: 3;
`;

type AdvancedFilterValueInputProps = {
  recordFilterId: string;
};

export const AdvancedFilterValueInput = ({
  recordFilterId,
}: AdvancedFilterValueInputProps) => {
  const { t } = useLingui();
  const dropdownId = `advanced-filter-view-filter-value-input-${recordFilterId}`;

  const objectFilterDropdownInstanceId =
    getAdvancedFilterObjectFilterDropdownComponentInstanceId(recordFilterId);

  const currentRecordFilters = useAtomComponentStateValue(
    currentRecordFiltersComponentState,
  );

  const subFieldNameUsedInDropdown = useAtomComponentStateValue(
    subFieldNameUsedInDropdownComponentState,
    objectFilterDropdownInstanceId,
  );

  const recordFilter = currentRecordFilters.find(
    (recordFilter) => recordFilter.id === recordFilterId,
  );

  const isDisabled = !recordFilter?.fieldMetadataId || !recordFilter.operand;

  const setObjectFilterDropdownSearchInput = useSetAtomComponentState(
    objectFilterDropdownSearchInputComponentState,
    objectFilterDropdownInstanceId,
  );

  const { setRecordFilterUsedInAdvancedFilterDropdownRow } =
    useSetRecordFilterUsedInAdvancedFilterDropdownRow();

  const operandHasNoInput =
    recordFilter && !configurableViewFilterOperands.has(recordFilter.operand);

  if (!isDefined(recordFilter)) {
    return null;
  }

  const handleFilterValueDropdownOpenChange = (isOpen: boolean) => {
    if (isOpen) {
      setRecordFilterUsedInAdvancedFilterDropdownRow(recordFilter);
    } else {
      setObjectFilterDropdownSearchInput('');
    }
  };

  const filterType = recordFilter.type;

  const dropdownContentSideOffset =
    filterType === 'DATE' || filterType === 'DATE_TIME'
      ? -33
      : DEFAULT_ADVANCED_FILTER_DROPDOWN_SIDE_OFFSET;

  const showFilterTextInputInsteadOfDropdown = shouldShowFilterTextInput({
    recordFilter,
    subFieldNameUsedInDropdown:
      subFieldNameUsedInDropdown ?? recordFilter.subFieldName,
  });

  return (
    <StyledValueDropdownContainer>
      {operandHasNoInput ? (
        <></>
      ) : isDisabled ? (
        <AdvancedFilterValueInputDropdownButtonClickableSelect
          recordFilterId={recordFilterId}
        />
      ) : showFilterTextInputInsteadOfDropdown ? (
        <AdvancedFilterDropdownTextInput recordFilter={recordFilter} />
      ) : (
        <DropdownRoot
          dropdownId={dropdownId}
          type={getFilterValueDropdownType(filterType)}
          onOpenChange={handleFilterValueDropdownOpenChange}
        >
          <Dropdown.Trigger render={<div />} nativeButton={false}>
            <AdvancedFilterValueInputDropdownButtonClickableSelect
              recordFilterId={recordFilterId}
            />
          </Dropdown.Trigger>
          <DropdownContent
            align="start"
            sideOffset={dropdownContentSideOffset}
            width={getFilterValueDropdownContentWidth(filterType)}
            aria-label={t`${recordFilter.label} filter value`}
          >
            <AdvancedFilterDropdownFilterInput
              recordFilter={recordFilter}
              filterDropdownId={dropdownId}
            />
          </DropdownContent>
        </DropdownRoot>
      )}
    </StyledValueDropdownContainer>
  );
};
