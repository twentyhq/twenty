import { useListenToMetadataOperationBrowserEvent } from '@/browser-event/hooks/useListenToMetadataOperationBrowserEvent';
import { useContextStoreObjectMetadataItemOrThrow } from '@/context-store/hooks/useContextStoreObjectMetadataItemOrThrow';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { useLoadRecordIndexStates } from '@/object-record/record-index/hooks/useLoadRecordIndexStates';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { viewFromViewIdFamilySelector } from '@/views/states/selectors/viewFromViewIdFamilySelector';
import { pendingViewSaveFamilyState } from '@/views/states/pendingViewSaveFamilyState';
import { useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';
import { AllMetadataName } from '~/generated-metadata/graphql';

export const RecordIndexViewFieldsSSESyncEffect = () => {
  const store = useStore();

  const { syncRecordIndexViewFields } = useLoadRecordIndexStates();
  const { objectMetadataItem } = useContextStoreObjectMetadataItemOrThrow();

  const contextStoreCurrentViewId = useAtomComponentStateValue(
    contextStoreCurrentViewIdComponentState,
  );

  useListenToMetadataOperationBrowserEvent({
    metadataName: AllMetadataName.viewField,
    onMetadataOperationBrowserEvent: async () => {
      if (!isDefined(contextStoreCurrentViewId)) {
        return;
      }

      // Syncing mid-save would overwrite local changes the server has not confirmed yet
      const pendingViewSaveAtom = pendingViewSaveFamilyState.atomFamily({
        viewId: contextStoreCurrentViewId,
      });

      let pendingViewSave = store.get(pendingViewSaveAtom);

      while (isDefined(pendingViewSave)) {
        await pendingViewSave;
        pendingViewSave = store.get(pendingViewSaveAtom);
      }

      const currentView = store.get(
        viewFromViewIdFamilySelector.selectorFamily({
          viewId: contextStoreCurrentViewId,
        }),
      );

      if (!isDefined(currentView)) {
        return;
      }

      syncRecordIndexViewFields(currentView, objectMetadataItem);
    },
  });

  return null;
};
