import { releaseComponentStatesByCacheKey } from '@/ui/utilities/state/component-state/utils/releaseComponentStatesByCacheKey';
import { createAtomComponentFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomComponentFamilySelector';
import { createAtomComponentFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomComponentFamilyState';
import { createAtomComponentSelector } from '@/ui/utilities/state/jotai/utils/createAtomComponentSelector';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';

const RELEASED_INSTANCE_ID = 'companies-view-id-released-page';
const KEPT_INSTANCE_ID = 'companies-view-id-kept-page';

describe('releaseComponentStatesByCacheKey', () => {
  it('drops the atoms of the matching instances and keeps the others', () => {
    const componentState = createAtomComponentState({
      key: 'releaseTestComponentState',
      defaultValue: false,
      componentInstanceContext: null,
    });
    const componentFamilyState = createAtomComponentFamilyState<
      boolean,
      string
    >({
      key: 'releaseTestComponentFamilyState',
      defaultValue: false,
      componentInstanceContext: null,
    });
    const componentSelector = createAtomComponentSelector({
      key: 'releaseTestComponentSelector',
      componentInstanceContext: null,
      get:
        ({ instanceId }) =>
        ({ get }) =>
          get(componentState, { instanceId }),
    });
    const componentFamilySelector = createAtomComponentFamilySelector<
      boolean,
      string
    >({
      key: 'releaseTestComponentFamilySelector',
      componentInstanceContext: null,
      get:
        ({ instanceId, familyKey }) =>
        ({ get }) =>
          get(componentFamilyState, { instanceId, familyKey }),
    });

    const getAtoms = (instanceId: string) => [
      componentState.atomFamily({ instanceId }),
      componentFamilyState.atomFamily({ instanceId, familyKey: 'record-id' }),
      componentSelector.selectorFamily({ instanceId }),
      componentFamilySelector.selectorFamily({
        instanceId,
        familyKey: 'record-id',
      }),
    ];

    const releasedAtoms = getAtoms(RELEASED_INSTANCE_ID);
    const derivedInstanceAtom = componentState.atomFamily({
      instanceId: `command-menu-${RELEASED_INSTANCE_ID}`,
    });
    const keptAtoms = getAtoms(KEPT_INSTANCE_ID);

    releaseComponentStatesByCacheKey((cacheKey) =>
      cacheKey.includes('released-page'),
    );

    getAtoms(RELEASED_INSTANCE_ID).forEach((atom, index) =>
      expect(atom).not.toBe(releasedAtoms[index]),
    );
    expect(
      componentState.atomFamily({
        instanceId: `command-menu-${RELEASED_INSTANCE_ID}`,
      }),
    ).not.toBe(derivedInstanceAtom);
    expect(getAtoms(KEPT_INSTANCE_ID)).toEqual(keptAtoms);
  });
});
