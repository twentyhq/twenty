import { useCurrentViewAtom } from '@/views/hooks/useCurrentViewAtom';
import { useSaveAnyFieldFilterToView } from '@/views/hooks/useSaveAnyFieldFilterToView';
import { useSaveRecordFiltersAndGroupFiltersToViewFiltersAndGroupFilters } from '@/views/hooks/useSaveRecordFiltersAndGroupFiltersToViewFiltersAndGroupFilters';
import { useSaveRecordSortsToViewSorts } from '@/views/hooks/useSaveRecordSortsToViewSorts';
import { t } from '@lingui/core/macro';
import { useAtomValue, useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

export const useSaveCurrentViewFiltersAndSorts = () => {
  const store = useStore();
  const currentViewAtom = useCurrentViewAtom();
  const expectedViewId = useAtomValue(currentViewAtom)?.currentView?.id;
  const { enqueueToast } = useToast();

  const { saveRecordFiltersAndGroupFiltersToViewFiltersAndGroupFilters } =
    useSaveRecordFiltersAndGroupFiltersToViewFiltersAndGroupFilters();

  const { saveRecordSortsToViewSorts } = useSaveRecordSortsToViewSorts();

  const { saveAnyFieldFilterToView } = useSaveAnyFieldFilterToView();

  const saveCurrentViewFilterAndSorts = async () => {
    for (const save of [
      saveRecordSortsToViewSorts,
      saveRecordFiltersAndGroupFiltersToViewFiltersAndGroupFilters,
      saveAnyFieldFilterToView,
    ]) {
      const view = store.get(currentViewAtom);
      const currentView = view?.currentView;

      if (!isDefined(currentView) || currentView.id !== expectedViewId) {
        enqueueToast({
          status: 'error',
          children: t`Could not finish saving. Reopen the view and try again.`,
        });

        return;
      }

      await save({
        currentView,
        reservedFieldMetadataId: view?.viewScope?.reservedFieldMetadataId,
      });
    }
  };

  return {
    saveCurrentViewFilterAndSorts,
  };
};
