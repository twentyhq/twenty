import { CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID } from '@/object-record/object-filter-dropdown/constants/CurrentWorkspaceMemberSelectableItemId';
import { objectFilterDropdownSearchInputComponentState } from '@/object-record/object-filter-dropdown/states/objectFilterDropdownSearchInputComponentState';
import { RelationFilterValueDropdownContent } from '@/object-record/record-filter/components/RelationFilterValueDropdownContent';
import { buildRelationFilterJsonValue } from '@/object-record/record-filter/utils/buildRelationFilterJsonValue';
import { useRecordsForSelect } from '@/object-record/select/hooks/useRecordsForSelect';
import { type SelectableItem } from '@/object-record/select/types/SelectableItem';
import { useAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentState';
import { useLingui } from '@lingui/react/macro';

const MAX_ITEM_NAMES_TO_DISPLAY = 3;

type ObjectFilterDropdownRelationSelectProps = {
  objectNameSingular: string;
  targetObjectLabelPlural: string;
  isCurrentWorkspaceMemberSelected: boolean;
  selectedRecordIds: string[];
  allowRequestsToTwentyIcons: boolean;
  getSelectedItemCountLabel: (count: number) => string;
  onChange: (filterValue: string, displayValue: string) => void;
};

export const ObjectFilterDropdownRelationSelect = ({
  objectNameSingular,
  targetObjectLabelPlural,
  isCurrentWorkspaceMemberSelected,
  selectedRecordIds,
  allowRequestsToTwentyIcons,
  getSelectedItemCountLabel,
  onChange,
}: ObjectFilterDropdownRelationSelectProps) => {
  const { t } = useLingui();

  const [objectFilterDropdownSearchInput, setObjectFilterDropdownSearchInput] =
    useAtomComponentState(objectFilterDropdownSearchInputComponentState);

  const { loading, filteredSelectedRecords, recordsToSelect, selectedRecords } =
    useRecordsForSelect({
      searchFilterText: objectFilterDropdownSearchInput,
      selectedIds: selectedRecordIds,
      objectNameSingular,
      limit: 10,
      allowRequestsToTwentyIcons,
    });

  const handleMultipleRecordSelectChange = ({
    itemToSelect,
    isNewSelectedValue,
  }: {
    itemToSelect: Pick<SelectableItem, 'id'>;
    isNewSelectedValue: boolean;
  }) => {
    if (loading) {
      return;
    }

    const isItemCurrentWorkspaceMember =
      itemToSelect.id === CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID;

    const selectedRecordIdsWithAddedRecord = [
      ...selectedRecordIds,
      itemToSelect.id,
    ];

    const selectedRecordIdsWithRemovedRecord = selectedRecordIds.filter(
      (id) => id !== itemToSelect.id,
    );

    const newSelectedRecordIds = isItemCurrentWorkspaceMember
      ? selectedRecordIds
      : isNewSelectedValue
        ? selectedRecordIdsWithAddedRecord
        : selectedRecordIdsWithRemovedRecord;

    const newIsCurrentWorkspaceMemberSelected = isItemCurrentWorkspaceMember
      ? isNewSelectedValue
      : isCurrentWorkspaceMemberSelected;

    const selectedRecordNames = [
      ...recordsToSelect,
      ...selectedRecords,
      ...filteredSelectedRecords,
    ]
      .filter(
        (record, index, self) =>
          self.findIndex((r) => r.id === record.id) === index,
      )
      .filter((record) => newSelectedRecordIds.includes(record.id))
      .map((record) => record.name);

    const selectedPinnedItemNames = newIsCurrentWorkspaceMemberSelected
      ? [t`Me`]
      : [];

    const selectedItemNames = [
      ...selectedPinnedItemNames,
      ...selectedRecordNames,
    ];

    const filterDisplayValue =
      selectedItemNames.length > MAX_ITEM_NAMES_TO_DISPLAY
        ? getSelectedItemCountLabel(selectedItemNames.length)
        : selectedItemNames.join(', ');

    onChange(
      buildRelationFilterJsonValue({
        isCurrentWorkspaceMemberSelected: newIsCurrentWorkspaceMemberSelected,
        selectedRecordIds: newSelectedRecordIds,
      }),
      filterDisplayValue,
    );
  };

  return (
    <RelationFilterValueDropdownContent
      objectNameSingular={objectNameSingular}
      targetObjectLabelPlural={targetObjectLabelPlural}
      searchFilter={objectFilterDropdownSearchInput}
      onSearchChange={setObjectFilterDropdownSearchInput}
      isCurrentWorkspaceMemberSelected={isCurrentWorkspaceMemberSelected}
      recordsToSelect={recordsToSelect}
      filteredSelectedRecords={filteredSelectedRecords}
      loading={loading}
      onSelectChange={handleMultipleRecordSelectChange}
    />
  );
};
