import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { getRelationObjectMetadataNameSingular } from '@/object-metadata/utils/formatFieldMetadataItemsAsFilterDefinitions';
import { getFieldMetadataItemById } from '@/object-metadata/utils/getFieldMetadataItemById';
import { CURRENT_WORKSPACE_MEMBER_SELECTABLE_ITEM_ID } from '@/object-record/object-filter-dropdown/constants/CurrentWorkspaceMemberSelectableItemId';
import { useApplyObjectFilterDropdownFilterValue } from '@/object-record/object-filter-dropdown/hooks/useApplyObjectFilterDropdownFilterValue';
import { useObjectFilterDropdownFilterValue } from '@/object-record/object-filter-dropdown/hooks/useObjectFilterDropdownFilterValue';
import { fieldMetadataItemUsedInDropdownComponentSelector } from '@/object-record/object-filter-dropdown/states/fieldMetadataItemUsedInDropdownComponentSelector';
import { objectFilterDropdownSearchInputComponentState } from '@/object-record/object-filter-dropdown/states/objectFilterDropdownSearchInputComponentState';
import { relationTargetFieldMetadataIdUsedInDropdownComponentState } from '@/object-record/object-filter-dropdown/states/relationTargetFieldMetadataIdUsedInDropdownComponentState';
import { selectedOperandInDropdownComponentState } from '@/object-record/object-filter-dropdown/states/selectedOperandInDropdownComponentState';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { RelationFilterValueDropdownContent } from '@/object-record/record-filter/components/RelationFilterValueDropdownContent';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { type SelectableItem } from '@/object-record/select/types/SelectableItem';
import { useRecordsForSelect } from '@/object-record/select/hooks/useRecordsForSelect';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { type RelationFilterValue } from '@/object-record/record-filter/types/RelationFilterValue';
import { buildRelationFilterJsonValue } from '@/object-record/record-filter/utils/buildRelationFilterJsonValue';
import {
  arrayOfUuidOrVariableSchema,
  isDefined,
  jsonRelationFilterValueSchema,
} from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { allowRequestsToTwentyIconsState } from '@/client-config/states/allowRequestsToTwentyIcons';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useLingui } from '@lingui/react/macro';

export const EMPTY_FILTER_VALUE: string = JSON.stringify({
  isCurrentWorkspaceMemberSelected: false,
  selectedRecordIds: [],
} satisfies Pick<
  RelationFilterValue,
  'isCurrentWorkspaceMemberSelected' | 'selectedRecordIds'
>);

export const MAX_RECORDS_TO_DISPLAY = 3;

type ObjectFilterDropdownRecordSelectProps = {
  recordFilterId?: string;
};

type ObjectFilterDropdownRecordSelectContentProps = {
  objectNameSingular: string;
  recordFilterId?: string;
};

// Owns the record-picker hooks. Rendered only once an object to pick from has
// been resolved, so its hooks always run in the same order.
const ObjectFilterDropdownRecordSelectContent = ({
  objectNameSingular,
  recordFilterId,
}: ObjectFilterDropdownRecordSelectContentProps) => {
  const { t } = useLingui();
  const fieldMetadataItemUsedInFilterDropdown = useAtomComponentSelectorValue(
    fieldMetadataItemUsedInDropdownComponentSelector,
  );

  const allowRequestsToTwentyIcons = useAtomStateValue(
    allowRequestsToTwentyIconsState,
  );

  const { objectFilterDropdownFilterValue } =
    useObjectFilterDropdownFilterValue();

  const { applyObjectFilterDropdownFilterValue } =
    useApplyObjectFilterDropdownFilterValue();

  const selectedOperandInDropdown = useAtomComponentStateValue(
    selectedOperandInDropdownComponentState,
  );

  const objectFilterDropdownSearchInput = useAtomComponentStateValue(
    objectFilterDropdownSearchInputComponentState,
  );

  const setObjectFilterDropdownSearchInput = useSetAtomComponentState(
    objectFilterDropdownSearchInputComponentState,
  );

  const currentRecordFilters = useAtomComponentStateValue(
    currentRecordFiltersComponentState,
  );

  const { isCurrentWorkspaceMemberSelected } = jsonRelationFilterValueSchema
    .catch({
      isCurrentWorkspaceMemberSelected: false,
      selectedRecordIds: arrayOfUuidOrVariableSchema.parse(
        objectFilterDropdownFilterValue,
      ),
    })
    .parse(objectFilterDropdownFilterValue);

  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular,
  });

  const objectLabelPlural = objectMetadataItem?.labelPlural;

  const firstSimpleRecordFilterForFieldMetadataItemUsedInDropdown =
    currentRecordFilters.find(
      (filter) =>
        filter.fieldMetadataId === fieldMetadataItemUsedInFilterDropdown?.id &&
        !isDefined(filter.recordFilterGroupId),
    );

  const recordFilterPassedInProps = currentRecordFilters.find(
    (filter) => filter.id === recordFilterId,
  );

  const recordFilterUsedInDropdown = isDefined(recordFilterId)
    ? recordFilterPassedInProps
    : firstSimpleRecordFilterForFieldMetadataItemUsedInDropdown;

  const { selectedRecordIds } = jsonRelationFilterValueSchema
    .catch({
      isCurrentWorkspaceMemberSelected: false,
      selectedRecordIds: arrayOfUuidOrVariableSchema.parse(
        recordFilterUsedInDropdown?.value,
      ),
    })
    .parse(recordFilterUsedInDropdown?.value);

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
      selectedItemNames.length > MAX_RECORDS_TO_DISPLAY
        ? `${selectedItemNames.length} ${objectLabelPlural.toLowerCase()}`
        : selectedItemNames.join(', ');

    if (isDefined(selectedOperandInDropdown)) {
      const newFilterValue = buildRelationFilterJsonValue({
        isCurrentWorkspaceMemberSelected:
          newIsCurrentWorkspaceMemberSelected ?? false,
        selectedRecordIds: newSelectedRecordIds,
      });

      applyObjectFilterDropdownFilterValue(newFilterValue, filterDisplayValue);
    }
  };

  return (
    <RelationFilterValueDropdownContent
      objectNameSingular={objectNameSingular}
      targetObjectLabelPlural={objectLabelPlural}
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

export const ObjectFilterDropdownRecordSelect = ({
  recordFilterId,
}: ObjectFilterDropdownRecordSelectProps) => {
  const fieldMetadataItemUsedInFilterDropdown = useAtomComponentSelectorValue(
    fieldMetadataItemUsedInDropdownComponentSelector,
  );

  const relationTargetFieldMetadataIdUsedInDropdown =
    useAtomComponentStateValue(
      relationTargetFieldMetadataIdUsedInDropdownComponentState,
    );

  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);

  if (!isDefined(fieldMetadataItemUsedInFilterDropdown)) {
    throw new Error(
      doNotTranslate('fieldMetadataItemUsedInFilterDropdown is not defined'),
    );
  }

  // Nested relation filters pick records from the leaf relation's target object
  // (company → accountOwner ⇒ WorkspaceMember); direct filters use the source.
  const relationTargetFieldMetadataItem = isDefined(
    relationTargetFieldMetadataIdUsedInDropdown,
  )
    ? getFieldMetadataItemById({
        fieldMetadataId: relationTargetFieldMetadataIdUsedInDropdown,
        objectMetadataItems,
      }).fieldMetadataItem
    : undefined;

  const effectiveFieldMetadataItem = isDefined(
    relationTargetFieldMetadataIdUsedInDropdown,
  )
    ? relationTargetFieldMetadataItem
    : fieldMetadataItemUsedInFilterDropdown;

  const objectNameSingular = isDefined(effectiveFieldMetadataItem)
    ? getRelationObjectMetadataNameSingular({
        field: effectiveFieldMetadataItem,
      })
    : undefined;

  // A stale filter whose relation-target field was deleted can't resolve an
  // object to pick records from — render nothing rather than crash.
  if (!isDefined(objectNameSingular)) {
    return null;
  }

  return (
    <ObjectFilterDropdownRecordSelectContent
      objectNameSingular={objectNameSingular}
      recordFilterId={recordFilterId}
    />
  );
};
