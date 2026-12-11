import { allowRequestsToTwentyIconsState } from '@/client-config/states/allowRequestsToTwentyIcons';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID } from '@/object-record/object-filter-dropdown/constants/CurrentWorkspaceMemberSelectableItemId';
import { getOperandLabel } from '@/object-record/object-filter-dropdown/utils/getOperandLabel';
import {
  buildWorkspaceMemberFilterJsonValue,
  parseWorkspaceMemberFilterValue,
} from '@/object-record/record-field/ui/form-types/utils/parseWorkspaceMemberFilterValue';
import { useRecordsForSelect } from '@/object-record/select/hooks/useRecordsForSelect';
import { DASHBOARD_RELATION_FILTER_OPERANDS } from '@/page-layout/dashboard-filters/constants/DashboardRelationFilterOperands';
import { useSetDashboardFilterValue } from '@/page-layout/dashboard-filters/hooks/useSetDashboardFilterValue';
import { SelectOptionIcon } from '@/ui/input/components/SelectOptionIcon';
import { DropdownMenuInnerSelect } from '@/ui/layout/dropdown/components/DropdownMenuInnerSelect';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconUserCircle } from 'twenty-ui/icon';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { type SelectOption } from 'twenty-ui/primitives/input';
import { normalizeSearchText } from 'twenty-ui/utilities';
import {
  type PageLayoutFilter,
  type PageLayoutFilterDefaultValue,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

const RECORDS_TO_SELECT_LIMIT = 10;

type DashboardRelationFilterDropdownContentProps = {
  relationFilter: Pick<PageLayoutFilter, 'id' | 'label' | 'defaultValue'>;
  targetObjectMetadataItem: Pick<
    EnrichedObjectMetadataItem,
    'nameSingular' | 'labelPlural'
  >;
};

export const DashboardRelationFilterDropdownContent = ({
  relationFilter,
  targetObjectMetadataItem,
}: DashboardRelationFilterDropdownContentProps) => {
  const { t } = useLingui();
  const { setDashboardFilterValue } = useSetDashboardFilterValue();
  const allowRequestsToTwentyIcons = useAtomStateValue(
    allowRequestsToTwentyIconsState,
  );
  const [searchFilter, setSearchFilter] = useState('');

  const filterValue: PageLayoutFilterDefaultValue =
    relationFilter.defaultValue ?? { operand: ViewFilterOperand.IS, value: '' };
  const { isCurrentWorkspaceMemberSelected, selectedRecordIds } =
    parseWorkspaceMemberFilterValue(filterValue.value);

  const { loading, filteredSelectedRecords, recordsToSelect } =
    useRecordsForSelect({
      searchFilterText: searchFilter,
      selectedIds: selectedRecordIds,
      objectNameSingular: targetObjectMetadataItem.nameSingular,
      limit: RECORDS_TO_SELECT_LIMIT,
      allowRequestsToTwentyIcons,
    });

  const isMeVisible =
    targetObjectMetadataItem.nameSingular ===
      StandardObjectNameSingular.WorkspaceMember &&
    normalizeSearchText(t`Me`).includes(normalizeSearchText(searchFilter));
  const records = [...filteredSelectedRecords, ...recordsToSelect];
  const hasNoResults = !loading && !isMeVisible && !isNonEmptyArray(records);

  const operandOptions: SelectOption[] = DASHBOARD_RELATION_FILTER_OPERANDS.map(
    (operand) => ({ label: getOperandLabel(operand), value: operand }),
  );

  const handleOperandChange = ({ value }: SelectOption) => {
    const operand = DASHBOARD_RELATION_FILTER_OPERANDS.find(
      (relationOperand) => relationOperand === value,
    );

    if (!isDefined(operand)) {
      return;
    }

    setDashboardFilterValue({
      filterId: relationFilter.id,
      value: { operand, value: filterValue.value },
    });
  };

  const handleSelectedValuesChange = (selectedValues: string[]) => {
    setDashboardFilterValue({
      filterId: relationFilter.id,
      value: {
        operand: filterValue.operand,
        value: buildWorkspaceMemberFilterJsonValue({
          isCurrentWorkspaceMemberSelected: selectedValues.includes(
            CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID,
          ),
          // Sorted so re-ticking the saved records gives back the saved value.
          selectedRecordIds: selectedValues
            .filter(
              (value) => value !== CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID,
            )
            .sort(),
        }),
      },
    });
  };

  const targetObjectLabelPlural = targetObjectMetadataItem.labelPlural;

  return (
    <>
      <Dropdown.Header>
        <Dropdown.Title>{relationFilter.label}</Dropdown.Title>
        <Dropdown.Close aria-label={t`Close`} />
      </Dropdown.Header>
      <DropdownMenuInnerSelect
        dropdownId={`dashboard-filter-${relationFilter.id}-operand`}
        aria-label={t`Operand`}
        selectedOption={
          operandOptions.find(({ value }) => value === filterValue.operand) ??
          operandOptions[0]
        }
        onChange={handleOperandChange}
        options={operandOptions}
        widthInPixels={GenericDropdownContentWidth.Large}
      />
      <Dropdown.Separator />
      <Dropdown.Search
        autoFocus
        value={searchFilter}
        onValueChange={setSearchFilter}
        placeholder={t`Search`}
        aria-label={t`Search ${targetObjectLabelPlural}`}
      />
      <Dropdown.Separator />
      <Dropdown.Section scrollable>
        <Dropdown.SelectionGroup
          multiple
          aria-label={relationFilter.label}
          value={[
            ...(isCurrentWorkspaceMemberSelected
              ? [CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID]
              : []),
            ...selectedRecordIds,
          ]}
          onValueChange={handleSelectedValuesChange}
        >
          {isMeVisible && (
            <Dropdown.OptionItem
              value={CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID}
              startIcon={<SelectOptionIcon Icon={IconUserCircle} />}
            >
              {t`Me`}
            </Dropdown.OptionItem>
          )}
          {records.map((record) => (
            <Dropdown.OptionItem
              key={record.id}
              value={record.id}
              startIcon={
                <Avatar
                  src={getAbsoluteImageUrl(record.avatarUrl)}
                  colorSeed={record.id}
                  name={record.name}
                  size="md"
                  shape={record.avatarShape}
                />
              }
            >
              {record.name}
            </Dropdown.OptionItem>
          ))}
        </Dropdown.SelectionGroup>
        {hasNoResults && <Dropdown.Empty>{t`No results`}</Dropdown.Empty>}
        {loading && <Dropdown.Loading>{t`Loading...`}</Dropdown.Loading>}
      </Dropdown.Section>
    </>
  );
};
