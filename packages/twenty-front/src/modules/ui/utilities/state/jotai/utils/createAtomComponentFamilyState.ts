import { atom } from 'jotai';

import { type ComponentInstanceStateContext } from '@/ui/utilities/state/component-state/types/ComponentInstanceStateContext';
import { globalComponentInstanceContextMap } from '@/ui/utilities/state/component-state/utils/globalComponentInstanceContextMap';
import { globalComponentStateAtomCaches } from '@/ui/utilities/state/component-state/utils/globalComponentStateAtomCaches';
import {
  type ComponentFamilyStateKey,
  type ComponentFamilyState,
} from '@/ui/utilities/state/jotai/types/ComponentFamilyState';
import { serializeFamilyKey } from '@/ui/utilities/state/jotai/utils/serializeFamilyKey';
import { isDefined } from 'twenty-shared/utils';

export const createAtomComponentFamilyState = <ValueType, FamilyKey>({
  key,
  defaultValue,
  componentInstanceContext,
}: {
  key: string;
  defaultValue: ValueType;
  componentInstanceContext: ComponentInstanceStateContext<any> | null;
}): ComponentFamilyState<ValueType, FamilyKey> => {
  if (isDefined(componentInstanceContext)) {
    globalComponentInstanceContextMap.set(key, componentInstanceContext);
  }

  const atomCache = new Map<
    string,
    ReturnType<ComponentFamilyState<ValueType, FamilyKey>['atomFamily']>
  >();

  globalComponentStateAtomCaches.add(atomCache);

  const familyFunction = ({
    instanceId,
    familyKey,
  }: ComponentFamilyStateKey<FamilyKey>): ReturnType<
    ComponentFamilyState<ValueType, FamilyKey>['atomFamily']
  > => {
    const cacheKey = `${instanceId}__${serializeFamilyKey(familyKey)}`;
    const existing = atomCache.get(cacheKey);

    if (existing !== undefined) {
      return existing;
    }

    const baseAtom = atom(defaultValue);
    baseAtom.debugLabel = `${key}__${cacheKey}`;
    atomCache.set(cacheKey, baseAtom);

    return baseAtom;
  };

  return {
    type: 'ComponentFamilyState',
    key,
    atomFamily: familyFunction,
  };
};
