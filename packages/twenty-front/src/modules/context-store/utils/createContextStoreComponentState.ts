import { contextStoreFamilyState } from '@/context-store/states/contextStoreFamilyState';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { contextStorePageInstanceIdFamilySelector } from '@/context-store/states/selectors/contextStorePageInstanceIdFamilySelector';
import { type ContextStore } from '@/context-store/types/ContextStore';
import { globalComponentInstanceContextMap } from '@/ui/utilities/state/component-state/utils/globalComponentInstanceContextMap';
import { type ComponentState } from '@/ui/utilities/state/jotai/types/ComponentState';
import { createAtomWritableFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomWritableFamilySelector';

export const createContextStoreComponentState = <
  ContextStoreFieldName extends keyof ContextStore,
>({
  key,
  fieldName,
}: {
  key: string;
  fieldName: ContextStoreFieldName;
}): ComponentState<ContextStore[ContextStoreFieldName]> => {
  globalComponentInstanceContextMap.set(
    key,
    ContextStoreComponentInstanceContext,
  );

  const contextStoreFieldFamilySelector = createAtomWritableFamilySelector<
    ContextStore[ContextStoreFieldName],
    string
  >({
    key,
    get:
      (contextStoreInstanceId) =>
      ({ get }) =>
        get(
          contextStoreFamilyState,
          get(contextStorePageInstanceIdFamilySelector, contextStoreInstanceId),
        )[fieldName],
    set:
      (contextStoreInstanceId) =>
      ({ get, set }, newValue) =>
        set(
          contextStoreFamilyState,
          get(contextStorePageInstanceIdFamilySelector, contextStoreInstanceId),
          (contextStore) => ({ ...contextStore, [fieldName]: newValue }),
        ),
  });

  return {
    type: 'ComponentState',
    key,
    atomFamily: ({ instanceId }) =>
      contextStoreFieldFamilySelector.selectorFamily(instanceId),
  };
};
