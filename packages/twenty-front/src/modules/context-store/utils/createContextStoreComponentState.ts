import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { contextStorePageInstanceIdFamilySelector } from '@/context-store/states/selectors/contextStorePageInstanceIdFamilySelector';
import { globalComponentInstanceContextMap } from '@/ui/utilities/state/component-state/utils/globalComponentInstanceContextMap';
import { type ComponentState } from '@/ui/utilities/state/jotai/types/ComponentState';
import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';
import { createAtomWritableFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomWritableFamilySelector';

export const createContextStoreComponentState = <ValueType>({
  key,
  defaultValue,
}: {
  key: string;
  defaultValue: ValueType;
}): ComponentState<ValueType> => {
  globalComponentInstanceContextMap.set(
    key,
    ContextStoreComponentInstanceContext,
  );

  const contextStorePageFamilyState = createAtomFamilyState<ValueType, string>({
    key: `${key}Page`,
    defaultValue,
  });

  const contextStoreFamilySelector = createAtomWritableFamilySelector<
    ValueType,
    string
  >({
    key,
    get:
      (contextStoreInstanceId) =>
      ({ get }) =>
        get(
          contextStorePageFamilyState,
          get(contextStorePageInstanceIdFamilySelector, contextStoreInstanceId),
        ),
    set:
      (contextStoreInstanceId) =>
      ({ get, set }, newValue) =>
        set(
          contextStorePageFamilyState,
          get(contextStorePageInstanceIdFamilySelector, contextStoreInstanceId),
          newValue,
        ),
  });

  return {
    type: 'ComponentState',
    key,
    atomFamily: ({ instanceId }) =>
      contextStoreFamilySelector.selectorFamily(instanceId),
  };
};
