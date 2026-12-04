import { atom } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

import { PANE_PAGE_POINTER_NAME_BY_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/PanePagePointerNameByContextStoreInstanceId';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { panePagePointersSelector } from '@/pane-page/states/selectors/panePagePointersSelector';
import { type ComponentState } from '@/ui/utilities/state/jotai/types/ComponentState';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';

type ContextStoreAtom<ValueType> = ReturnType<
  ComponentState<ValueType>['atomFamily']
>;

// A pane's instance id reads the page that pane shows, resolved in the store so that
// a page change only notifies the readers whose value differs between the two pages
export const createContextStoreComponentState = <ValueType>({
  key,
  defaultValue,
}: {
  key: string;
  defaultValue: ValueType;
}): ComponentState<ValueType> => {
  const pageComponentState = createAtomComponentState<ValueType>({
    key,
    defaultValue,
    componentInstanceContext: ContextStoreComponentInstanceContext,
  });

  const panePageAtomCache = new Map<string, ContextStoreAtom<ValueType>>();

  return {
    ...pageComponentState,
    atomFamily: ({ instanceId }) => {
      const panePagePointerName =
        PANE_PAGE_POINTER_NAME_BY_CONTEXT_STORE_INSTANCE_ID.get(instanceId);

      if (!isDefined(panePagePointerName)) {
        return pageComponentState.atomFamily({ instanceId });
      }

      const cachedPanePageAtom = panePageAtomCache.get(instanceId);

      if (isDefined(cachedPanePageAtom)) {
        return cachedPanePageAtom;
      }

      const panePageAtom: ContextStoreAtom<ValueType> = atom(
        (get) => {
          const panePageInstanceId = get(panePagePointersSelector.atom)[
            panePagePointerName
          ];

          return isDefined(panePageInstanceId)
            ? get(
                pageComponentState.atomFamily({
                  instanceId: panePageInstanceId,
                }),
              )
            : defaultValue;
        },
        (get, set, valueOrUpdater) => {
          const panePageInstanceId = get(panePagePointersSelector.atom)[
            panePagePointerName
          ];

          if (!isDefined(panePageInstanceId)) {
            return;
          }

          set(
            pageComponentState.atomFamily({ instanceId: panePageInstanceId }),
            valueOrUpdater,
          );
        },
      );

      panePageAtom.debugLabel = `${key}__${instanceId}`;
      panePageAtomCache.set(instanceId, panePageAtom);

      return panePageAtom;
    },
  };
};
