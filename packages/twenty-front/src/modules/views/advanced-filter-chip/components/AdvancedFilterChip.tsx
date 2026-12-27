import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { useChildRecordFiltersAndRecordFilterGroups } from '@/object-record/advanced-filter/hooks/useChildRecordFiltersAndRecordFilterGroups';
import { rootLevelRecordFilterGroupComponentSelector } from '@/object-record/advanced-filter/states/rootLevelRecordFilterGroupComponentSelector';
import { useRemoveRecordFilterGroup } from '@/object-record/record-filter-group/hooks/useRemoveRecordFilterGroup';
import { useRemoveRootRecordFilterGroupIfEmpty } from '@/object-record/record-filter-group/hooks/useRemoveRootRecordFilterGroupIfEmpty';
import { currentRecordFilterGroupsComponentState } from '@/object-record/record-filter-group/states/currentRecordFilterGroupsComponentState';

import { SOFT_DELETE_FILTER_FIELD_NAME } from '@/object-record/record-filter/constants/SoftDeleteFilterFieldName';
import { useRemoveRecordFilter } from '@/object-record/record-filter/hooks/useRemoveRecordFilter';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { getAllRecordFilterDescendantsOfRecordFilterGroup } from '@/object-record/record-filter/utils/getAllRecordFilterDescendantsOfRecordFilterGroup';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { type MouseEvent, useMemo } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { FilterChip } from 'twenty-ui/components/input';
import { IconFilter, IconX } from 'twenty-ui/icon';

type AdvancedFilterChipProps = {
  isEditorOpen: boolean;
};

export const AdvancedFilterChip = ({
  isEditorOpen,
}: AdvancedFilterChipProps) => {
  const { t } = useLingui();
  const { closeDropdown } = useCloseDropdown();

  const currentRecordFilterGroups = useAtomComponentStateValue(
    currentRecordFilterGroupsComponentState,
  );

  const currentRecordFilters = useAtomComponentStateValue(
    currentRecordFiltersComponentState,
  );

  const advancedRecordFilterIds = currentRecordFilters
    .filter((recordFilter) => isDefined(recordFilter.recordFilterGroupId))
    .map((recordFilter) => recordFilter.id);

  const { removeRecordFilter } = useRemoveRecordFilter();
  const { removeRecordFilterGroup } = useRemoveRecordFilterGroup();

  const { removeRootRecordFilterGroupIfEmpty } =
    useRemoveRootRecordFilterGroupIfEmpty();

  const rootRecordFilterGroup = useAtomComponentSelectorValue(
    rootLevelRecordFilterGroupComponentSelector,
  );

  const { childRecordFiltersAndRecordFilterGroups } =
    useChildRecordFiltersAndRecordFilterGroups({
      recordFilterGroupId: rootRecordFilterGroup?.id,
    });

  const handleRemoveClick = (event: MouseEvent) => {
    event.stopPropagation();
    closeDropdown();

    const viewFilterGroupIds = currentRecordFilterGroups.map(
      (recordFilterGroup) => recordFilterGroup.id,
    );

    for (const viewFilterGroupId of viewFilterGroupIds) {
      removeRecordFilterGroup(viewFilterGroupId);
    }

    for (const recordFilterId of advancedRecordFilterIds) {
      removeRecordFilter({ recordFilterId });
    }

    removeRootRecordFilterGroupIfEmpty();
  };

  const advancedFilterCount = childRecordFiltersAndRecordFilterGroups.length;

  const chipLabel = plural(advancedFilterCount, {
    one: `${advancedFilterCount} advanced rule`,
    other: `${advancedFilterCount} advanced rules`,
  });

  const { objectMetadataItems } = useObjectMetadataItems();

  const hasAnyDeletedAtFilterInAdvancedFilters = useMemo(() => {
    const recordFiltersDescendantOfRootGroup = rootRecordFilterGroup?.id
      ? getAllRecordFilterDescendantsOfRecordFilterGroup({
          recordFilterGroupId: rootRecordFilterGroup?.id,
          recordFilterGroups: currentRecordFilterGroups,
          recordFilters: currentRecordFilters,
        })
      : [];

    const fieldMetadataItems = objectMetadataItems.flatMap(
      (item) => item.fields,
    );

    return recordFiltersDescendantOfRootGroup.some((recordFilter) => {
      const correspondingMetadataItem = fieldMetadataItems.find(
        (fieldMetadataItem) =>
          fieldMetadataItem.id === recordFilter.fieldMetadataId,
      );

      if (isDefined(correspondingMetadataItem)) {
        return correspondingMetadataItem.name === SOFT_DELETE_FILTER_FIELD_NAME;
      }

      return false;
    });
  }, [
    currentRecordFilterGroups,
    currentRecordFilters,
    rootRecordFilterGroup,
    objectMetadataItems,
  ]);

  return (
    <FilterChip.Root
      aria-label={chipLabel}
      color={hasAnyDeletedAtFilterInAdvancedFilters ? 'danger' : 'neutral'}
    >
      <FilterChip.Property
        aria-haspopup="dialog"
        aria-expanded={isEditorOpen}
        startIcon={<IconFilter />}
      >
        {chipLabel}
      </FilterChip.Property>
      <FilterChip.Action
        aria-label={t`Remove advanced filter`}
        onClick={handleRemoveClick}
      >
        <IconX />
      </FilterChip.Action>
    </FilterChip.Root>
  );
};
