import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { useRecordIndexContextOrUndefined } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { viewFromViewIdFamilySelector } from '@/views/states/selectors/viewFromViewIdFamilySelector';
import { isNonEmptyString } from '@sniptt/guards';
import { atom } from 'jotai';
import { useMemo } from 'react';
import { isDefined } from 'twenty-shared/utils';

export const useCurrentViewAtom = () => {
  const viewIdAtom = useAtomComponentStateCallbackState(
    contextStoreCurrentViewIdComponentState,
  );
  const viewScopeAtom = useRecordIndexContextOrUndefined()?.viewScopeAtom;

  return useMemo(
    () =>
      atom((get) => {
        const viewId = get(viewIdAtom);

        if (!isDefined(viewScopeAtom)) {
          const currentView = isNonEmptyString(viewId)
            ? get(viewFromViewIdFamilySelector.selectorFamily({ viewId }))
            : undefined;

          return { currentView, viewScope: undefined };
        }

        const viewScope = get(viewScopeAtom);

        if (isDefined(viewScope) && viewScope.currentView.id === viewId) {
          return { currentView: viewScope.currentView, viewScope };
        }
      }),
    [viewIdAtom, viewScopeAtom],
  );
};
