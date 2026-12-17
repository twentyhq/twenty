import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { useRecordIndexContextOrUndefined } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { viewFromViewIdFamilySelector } from '@/views/states/selectors/viewFromViewIdFamilySelector';
import { resolveCurrentViewSnapshot } from '@/views/utils/resolveCurrentViewSnapshot';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

export const useGetCurrentViewSnapshot = (viewBarComponentId?: string) => {
  const store = useStore();
  const viewIdState = useAtomComponentStateCallbackState(
    contextStoreCurrentViewIdComponentState,
    viewBarComponentId,
  );
  const viewScopeAtom = useRecordIndexContextOrUndefined()?.viewScopeAtom;

  const getCurrentViewSnapshot = useCallback(() => {
    const viewId = store.get(viewIdState);

    if (!isDefined(viewId)) {
      return;
    }

    const source = isDefined(viewScopeAtom)
      ? { viewScope: store.get(viewScopeAtom) }
      : {
          unscopedView: store.get(
            viewFromViewIdFamilySelector.selectorFamily({ viewId }),
          ),
        };

    return resolveCurrentViewSnapshot({ viewId, ...source });
  }, [store, viewIdState, viewScopeAtom]);

  return { getCurrentViewSnapshot };
};
