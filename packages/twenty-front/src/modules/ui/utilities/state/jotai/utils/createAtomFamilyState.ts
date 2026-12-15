import { atom } from 'jotai';
import { atomWithStorage, createJSONStorage } from 'jotai/utils';
import { isDefined } from 'twenty-shared/utils';

import { type FamilyState } from '@/ui/utilities/state/jotai/types/FamilyState';
import { type JotaiSyncStorage } from '@/ui/utilities/state/jotai/types/JotaiSyncStorage';
import { registerRoutedFlowStateScopeRelease } from '@/ui/utilities/state/jotai/utils/routedFlowStateScopeRegistry';
import { serializeFamilyKey } from '@/ui/utilities/state/jotai/utils/serializeFamilyKey';

export const createAtomFamilyState = <ValueType, FamilyKey>({
  key,
  defaultValue,
  useLocalStorage = false,
  useSessionStorage = false,
  localStorageOptions,
  storage,
  scope,
}: {
  key: string;
  defaultValue: ValueType;
  useLocalStorage?: boolean;
  useSessionStorage?: boolean;
  localStorageOptions?: { getOnInit?: boolean };
  storage?: JotaiSyncStorage<ValueType>;
  scope?: 'routed-flow';
}): FamilyState<ValueType, FamilyKey> => {
  const atomCache = new Map<
    string,
    ReturnType<FamilyState<ValueType, FamilyKey>['atomFamily']>
  >();

  if (scope === 'routed-flow') {
    registerRoutedFlowStateScopeRelease((scopeId) => {
      const scopedKeyPrefix = `${scopeId}__`;

      for (const cacheKey of atomCache.keys()) {
        if (cacheKey.startsWith(scopedKeyPrefix)) {
          atomCache.delete(cacheKey);
        }
      }
    });
  }

  const getAtomForCacheKey = (
    familyKey: FamilyKey,
    scopeId?: string,
  ): ReturnType<FamilyState<ValueType, FamilyKey>['atomFamily']> => {
    const familyCacheKey = serializeFamilyKey(familyKey);
    const cacheKey = isDefined(scopeId)
      ? `${scopeId}__${familyCacheKey}`
      : familyCacheKey;

    const existing = atomCache.get(cacheKey);

    if (existing !== undefined) {
      return existing;
    }

    const atomKey = `${key}__${cacheKey}`;

    const buildBaseAtom = () => {
      if (isDefined(storage)) {
        return atomWithStorage<ValueType>(
          atomKey,
          defaultValue,
          storage,
          localStorageOptions ?? { getOnInit: true },
        );
      }

      if (useSessionStorage) {
        return atomWithStorage<ValueType>(
          atomKey,
          defaultValue,
          createJSONStorage<ValueType>(() => sessionStorage),
          { getOnInit: true },
        );
      }

      if (useLocalStorage) {
        return atomWithStorage<ValueType>(
          atomKey,
          defaultValue,
          undefined,
          localStorageOptions ?? undefined,
        );
      }

      return atom(defaultValue);
    };

    const baseAtom = buildBaseAtom();
    baseAtom.debugLabel = atomKey;
    atomCache.set(cacheKey, baseAtom);

    return baseAtom;
  };

  const familyFunction = (
    familyKey: FamilyKey,
  ): ReturnType<FamilyState<ValueType, FamilyKey>['atomFamily']> =>
    getAtomForCacheKey(familyKey);

  return Object.assign(familyFunction, {
    type: 'FamilyState' as const,
    key,
    scope,
    atomFamily: familyFunction,
    getAtom: (familyKey: FamilyKey, scopeId: string | null) =>
      getAtomForCacheKey(
        familyKey,
        scope === 'routed-flow' ? (scopeId ?? undefined) : undefined,
      ),
  });
};
