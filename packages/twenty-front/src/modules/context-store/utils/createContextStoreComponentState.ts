import { contextStoreEntriesFamilyState } from '@/context-store/states/contextStoreEntriesFamilyState';
import { contextStoreEntryIdByInstanceIdFamilyState } from '@/context-store/states/contextStoreEntryIdByInstanceIdFamilyState';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { type ContextStoreEntry } from '@/context-store/types/ContextStoreEntry';
import { globalComponentInstanceContextMap } from '@/ui/utilities/state/component-state/utils/globalComponentInstanceContextMap';
import { type ComponentState } from '@/ui/utilities/state/jotai/types/ComponentState';
import { createAtomWritableFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomWritableFamilySelector';

export const createContextStoreComponentState = <
  ContextStoreEntryFieldName extends keyof ContextStoreEntry,
>({
  key,
  fieldName,
}: {
  key: string;
  fieldName: ContextStoreEntryFieldName;
}): ComponentState<ContextStoreEntry[ContextStoreEntryFieldName]> => {
  globalComponentInstanceContextMap.set(
    key,
    ContextStoreComponentInstanceContext,
  );

  const contextStoreEntryFieldFamilySelector = createAtomWritableFamilySelector<
    ContextStoreEntry[ContextStoreEntryFieldName],
    string
  >({
    key,
    get:
      (contextStoreInstanceId) =>
      ({ get }) =>
        get(
          contextStoreEntriesFamilyState,
          get(
            contextStoreEntryIdByInstanceIdFamilyState,
            contextStoreInstanceId,
          ) ?? contextStoreInstanceId,
        )[fieldName],
    set:
      (contextStoreInstanceId) =>
      ({ get, set }, newValue) =>
        set(
          contextStoreEntriesFamilyState,
          get(
            contextStoreEntryIdByInstanceIdFamilyState,
            contextStoreInstanceId,
          ) ?? contextStoreInstanceId,
          (contextStoreEntry) => ({
            ...contextStoreEntry,
            [fieldName]: newValue,
          }),
        ),
  });

  return {
    type: 'ComponentState',
    key,
    atomFamily: ({ instanceId }) =>
      contextStoreEntryFieldFamilySelector.selectorFamily(instanceId),
  };
};
