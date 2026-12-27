import { StandardObjectNameSingular } from 'twenty-shared/types';
import { CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID } from '@/object-record/object-filter-dropdown/constants/CurrentWorkspaceMemberSelectableItemId';
import { useApplyObjectFilterDropdownFilterValue } from '@/object-record/object-filter-dropdown/hooks/useApplyObjectFilterDropdownFilterValue';
import { useObjectFilterDropdownFilterValue } from '@/object-record/object-filter-dropdown/hooks/useObjectFilterDropdownFilterValue';
import { objectFilterDropdownSearchInputComponentState } from '@/object-record/object-filter-dropdown/states/objectFilterDropdownSearchInputComponentState';
import { RelationFilterValueDropdownContent } from '@/object-record/record-filter/components/RelationFilterValueDropdownContent';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useRecordsForSelect } from '@/object-record/select/hooks/useRecordsForSelect';
import { type SelectableItem } from '@/object-record/select/types/SelectableItem';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { type RelationFilterValue } from '@/object-record/record-filter/types/RelationFilterValue';
import { buildRelationFilterJsonValue } from '@/object-record/record-filter/utils/buildRelationFilterJsonValue';
import {
  arrayOfUuidOrVariableSchema,
  jsonRelationFilterValueSchema,
} from 'twenty-shared/utils';
import { useLingui } from '@lingui/react/macro';

export const EMPTY_ACTOR_FILTER_VALUE: string = JSON.stringify({
  isCurrentWorkspaceMemberSelected: false,
  selectedRecordIds: [],
} satisfies Pick<
  RelationFilterValue,
  'isCurrentWorkspaceMemberSelected' | 'selectedRecordIds'
>);

export const MAX_WORKSPACE_MEMBERS_TO_DISPLAY = 3;

export const ObjectFilterDropdownActorSelect = () => {
  const { t } = useLingui();
  const { objectFilterDropdownFilterValue } =
    useObjectFilterDropdownFilterValue();

  const { applyObjectFilterDropdownFilterValue } =
    useApplyObjectFilterDropdownFilterValue();

  const objectFilterDropdownSearchInput = useAtomComponentStateValue(
    objectFilterDropdownSearchInputComponentState,
  );

  const setObjectFilterDropdownSearchInput = useSetAtomComponentState(
    objectFilterDropdownSearchInputComponentState,
  );

  const { isCurrentWorkspaceMemberSelected, selectedRecordIds } =
    jsonRelationFilterValueSchema
      .catch({
        isCurrentWorkspaceMemberSelected: false,
        selectedRecordIds: arrayOfUuidOrVariableSchema.parse(
          objectFilterDropdownFilterValue,
        ),
      })
      .parse(objectFilterDropdownFilterValue);

  const { loading, filteredSelectedRecords, recordsToSelect, selectedRecords } =
    useRecordsForSelect({
      searchFilterText: objectFilterDropdownSearchInput,
      selectedIds: selectedRecordIds,
      objectNameSingular: StandardObjectNameSingular.WorkspaceMember,
      limit: 10,
      allowRequestsToTwentyIcons: false,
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

    const numberOfSelectedItems = selectedItemNames.length;

    const filterDisplayValue =
      numberOfSelectedItems > MAX_WORKSPACE_MEMBERS_TO_DISPLAY
        ? t`${numberOfSelectedItems} workspace members`
        : selectedItemNames.join(', ');

    const newFilterValue = buildRelationFilterJsonValue({
      isCurrentWorkspaceMemberSelected:
        newIsCurrentWorkspaceMemberSelected ?? false,
      selectedRecordIds: newSelectedRecordIds,
    });

    applyObjectFilterDropdownFilterValue(newFilterValue, filterDisplayValue);
  };

  return (
    <RelationFilterValueDropdownContent
      objectNameSingular={StandardObjectNameSingular.WorkspaceMember}
      targetObjectLabelPlural={t`Workspace members`}
      searchFilter={objectFilterDropdownSearchInput}
      onSearchChange={setObjectFilterDropdownSearchInput}
      isCurrentWorkspaceMemberSelected={
        isCurrentWorkspaceMemberSelected ?? false
      }
      recordsToSelect={recordsToSelect}
      filteredSelectedRecords={filteredSelectedRecords}
      loading={loading}
      onSelectChange={handleMultipleRecordSelectChange}
    />
  );
};
