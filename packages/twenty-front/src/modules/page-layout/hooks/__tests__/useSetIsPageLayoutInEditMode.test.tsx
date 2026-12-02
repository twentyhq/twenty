import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { useSetIsPageLayoutInEditMode } from '@/page-layout/hooks/useSetIsPageLayoutInEditMode';
import {
  PAGE_LAYOUT_TEST_INSTANCE_ID,
  PageLayoutTestWrapper,
} from '@/page-layout/hooks/__tests__/PageLayoutTestWrapper';
import { isDashboardInEditModeFamilySelector } from '@/page-layout/states/selectors/isDashboardInEditModeFamilySelector';
import { dashboardPageLayoutIdsInEditModeState } from '@/page-layout/states/dashboardPageLayoutIdsInEditModeState';
import { act, renderHook } from '@testing-library/react';
import { createStore } from 'jotai';
import { type ReactNode } from 'react';
import { PageLayoutType } from '~/generated-metadata/graphql';

const getWrapper =
  (store = createStore()) =>
  ({ children }: { children: ReactNode }) => (
    <PageLayoutTestWrapper
      store={store}
      layoutType={PageLayoutType.DASHBOARD}
      instanceId={PAGE_LAYOUT_TEST_INSTANCE_ID}
    >
      {children}
    </PageLayoutTestWrapper>
  );

describe('useSetIsPageLayoutInEditMode', () => {
  it('should block dashboard edit mode while global layout customization is active', () => {
    const store = createStore();
    const wrapper = getWrapper(store);

    store.set(isLayoutCustomizationModeEnabledState.atom, true);

    const { result } = renderHook(
      () => useSetIsPageLayoutInEditMode(PAGE_LAYOUT_TEST_INSTANCE_ID),
      {
        wrapper,
      },
    );

    act(() => {
      result.current.setIsPageLayoutInEditMode(true);
    });

    expect(
      store.get(
        isDashboardInEditModeFamilySelector.selectorFamily(
          PAGE_LAYOUT_TEST_INSTANCE_ID,
        ),
      ),
    ).toBe(false);
  });

  it('removes only the dashboard whose edit ended', () => {
    const store = createStore();
    const wrapper = getWrapper(store);

    store.set(dashboardPageLayoutIdsInEditModeState.atom, ['other-dashboard']);

    const { result } = renderHook(
      () => useSetIsPageLayoutInEditMode(PAGE_LAYOUT_TEST_INSTANCE_ID),
      {
        wrapper,
      },
    );

    act(() => {
      result.current.setIsPageLayoutInEditMode(true);
    });

    expect(
      store.get(
        isDashboardInEditModeFamilySelector.selectorFamily(
          PAGE_LAYOUT_TEST_INSTANCE_ID,
        ),
      ),
    ).toBe(true);

    act(() => {
      result.current.setIsPageLayoutInEditMode(false);
    });

    expect(store.get(dashboardPageLayoutIdsInEditModeState.atom)).toEqual([
      'other-dashboard',
    ]);
  });
});
