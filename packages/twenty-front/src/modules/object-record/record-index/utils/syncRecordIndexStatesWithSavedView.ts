import { type useStore } from 'jotai';

import { flattenedFieldMetadataItemsSelector } from '@/object-metadata/states/flattenedFieldMetadataItemsSelector';
import { currentRecordFilterGroupsComponentState } from '@/object-record/record-filter-group/states/currentRecordFilterGroupsComponentState';
import { anyFieldFilterValueComponentState } from '@/object-record/record-filter/states/anyFieldFilterValueComponentState';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { currentRecordSortsComponentState } from '@/object-record/record-sort/states/currentRecordSortsComponentState';
import { type ComponentState } from '@/ui/utilities/state/jotai/types/ComponentState';
import { type View } from '@/views/types/View';
import { areViewFilterGroupsDifferentFromRecordFilterGroups } from '@/views/utils/areViewFilterGroupsDifferentFromRecordFilterGroups';
import { areViewFiltersDifferentFromRecordFilters } from '@/views/utils/areViewFiltersDifferentFromRecordFilters';
import { areViewSortsDifferentFromRecordSorts } from '@/views/utils/areViewSortsDifferentFromRecordSorts';
import { isViewAnyFieldFilterDifferentFromAnyFieldFilter } from '@/views/utils/isViewAnyFieldFilterDifferentFromAnyFieldFilter';
import { mapViewFilterGroupsToRecordFilterGroups } from '@/views/utils/mapViewFilterGroupsToRecordFilterGroups';
import { mapViewFiltersToFilters } from '@/views/utils/mapViewFiltersToFilters';

export const syncRecordIndexStatesWithSavedView = ({
  store,
  recordIndexId,
  previousSavedView,
  savedView,
}: {
  store: ReturnType<typeof useStore>;
  recordIndexId: string;
  previousSavedView: View;
  savedView: View;
}) => {
  const followSavedViewUnlessEdited = <TValue>({
    componentState,
    isDifferentFromView,
    getValueFromView,
  }: {
    componentState: ComponentState<TValue>;
    isDifferentFromView: (view: View, value: TValue) => boolean;
    getValueFromView: (view: View) => TValue;
  }) => {
    const atom = componentState.atomFamily({ instanceId: recordIndexId });
    const value = store.get(atom);

    if (
      isDifferentFromView(previousSavedView, value) ||
      !isDifferentFromView(savedView, value)
    ) {
      return;
    }

    store.set(atom, getValueFromView(savedView));
  };

  followSavedViewUnlessEdited({
    componentState: currentRecordFilterGroupsComponentState,
    isDifferentFromView: (view, recordFilterGroups) =>
      areViewFilterGroupsDifferentFromRecordFilterGroups({
        view,
        recordFilterGroups,
      }),
    getValueFromView: (view) =>
      mapViewFilterGroupsToRecordFilterGroups(view.viewFilterGroups ?? []),
  });

  followSavedViewUnlessEdited({
    componentState: currentRecordFiltersComponentState,
    isDifferentFromView: (view, recordFilters) =>
      areViewFiltersDifferentFromRecordFilters({
        viewFilters: view.viewFilters,
        recordFilters,
      }),
    getValueFromView: (view) =>
      mapViewFiltersToFilters(
        view.viewFilters,
        store.get(flattenedFieldMetadataItemsSelector.atom),
      ),
  });

  followSavedViewUnlessEdited({
    componentState: currentRecordSortsComponentState,
    isDifferentFromView: (view, recordSorts) =>
      areViewSortsDifferentFromRecordSorts({
        viewSorts: view.viewSorts,
        recordSorts,
      }),
    getValueFromView: (view) => view.viewSorts,
  });

  followSavedViewUnlessEdited({
    componentState: anyFieldFilterValueComponentState,
    isDifferentFromView: (view, anyFieldFilterValue) =>
      isViewAnyFieldFilterDifferentFromAnyFieldFilter({
        viewAnyFieldFilterValue: view.anyFieldFilterValue,
        anyFieldFilterValue,
      }),
    getValueFromView: (view) => view.anyFieldFilterValue ?? '',
  });
};
