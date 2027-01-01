import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { contextStoreRecordShowParentViewComponentState } from '@/context-store/states/contextStoreRecordShowParentViewComponentState';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { flattenedFieldMetadataItemsSelector } from '@/object-metadata/states/flattenedFieldMetadataItemsSelector';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useFilterValueDependencies } from '@/object-record/record-filter/hooks/useFilterValueDependencies';
import { isRecordFilterAboutSoftDelete } from '@/object-record/record-filter/utils/isRecordFilterAboutSoftDelete';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { viewFromViewIdFamilySelector } from '@/views/states/selectors/viewFromViewIdFamilySelector';
import { getQueryVariablesFromFiltersAndSorts } from '@/views/utils/getQueryVariablesFromFiltersAndSorts';
import { turnViewPresetFilterIntoRecordGqlOperationFilter } from 'twenty-shared/ai';
import { combineFilters } from 'twenty-shared/utils';

export const useQueryVariablesFromParentView = ({
  objectMetadataItem,
}: {
  objectMetadataItem: EnrichedObjectMetadataItem;
}) => {
  const { objectMetadataItems } = useObjectMetadataItems();

  const flattenedFieldMetadataItems = useAtomStateValue(
    flattenedFieldMetadataItemsSelector,
  );

  const contextStoreRecordShowParentView = useAtomComponentStateValue(
    contextStoreRecordShowParentViewComponentState,
  );

  const { filterValueDependencies } = useFilterValueDependencies();

  const parentView =
    contextStoreRecordShowParentView?.parentViewObjectNameSingular ===
    objectMetadataItem.nameSingular
      ? contextStoreRecordShowParentView
      : undefined;

  const savedParentView = useAtomFamilySelectorValue(
    viewFromViewIdFamilySelector,
    { viewId: parentView?.parentViewId ?? '' },
  );

  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);

  const parentViewPresetFilter =
    turnViewPresetFilterIntoRecordGqlOperationFilter({
      presetFilter: savedParentView?.presetFilter,
      currentWorkspaceMemberId: currentWorkspaceMember?.id,
    });

  const { filter: parentViewFilter, orderBy } =
    getQueryVariablesFromFiltersAndSorts({
      recordFilterGroups: parentView?.parentViewFilterGroups ?? [],
      recordFilters: parentView?.parentViewFilters ?? [],
      recordSorts: parentView?.parentViewSorts ?? [],
      objectMetadataItem,
      objectMetadataItems,
      fieldMetadataItems: flattenedFieldMetadataItems,
      filterValueDependencies,
    });

  const filter = combineFilters([parentViewFilter, parentViewPresetFilter]);

  const isSoftDeleteFilterActive =
    parentView?.parentViewFilters.some((recordFilter) =>
      isRecordFilterAboutSoftDelete({ recordFilter, objectMetadataItems }),
    ) ?? false;

  return {
    filter,
    orderBy,
    isSoftDeleteFilterActive,
  };
};
