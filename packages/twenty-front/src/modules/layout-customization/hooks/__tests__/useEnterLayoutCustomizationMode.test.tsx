import { renderHook } from '@testing-library/react';
import { Provider as JotaiProvider, createStore } from 'jotai';
import { type ReactNode } from 'react';

import { commandMenuItemsDraftState } from '@/command-menu-item/edit/states/commandMenuItemsDraftState';
import { useEnterLayoutCustomizationMode } from '@/layout-customization/hooks/useEnterLayoutCustomizationMode';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { currentNavigationMenuTabIdState } from '@/navigation-menu-item/common/states/currentNavigationMenuTabIdState';
import { navigationMenuItemsDraftState } from '@/navigation-menu-item/common/states/navigationMenuItemsDraftState';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { isNavigationDrawerExpandedState } from '@/ui/navigation/states/isNavigationDrawerExpanded';
import { PermissionFlagType } from '~/generated-metadata/graphql';

jest.mock('@/settings/roles/hooks/useHasPermissionFlag');
jest.mock('@/side-panel/hooks/useNavigateSidePanel', () => ({
  useNavigateSidePanel: () => ({
    navigateSidePanel: jest.fn(),
  }),
}));
const mockUseActiveNavigationMenuTab = jest.fn();

jest.mock(
  '@/navigation-menu-item/display/hooks/useActiveNavigationMenuTab',
  () => ({
    useActiveNavigationMenuTab: () => mockUseActiveNavigationMenuTab(),
  }),
);
const mockEnqueueToast = jest.fn();

jest.mock('twenty-ui/components/feedback', () => ({
  ...jest.requireActual('twenty-ui/components/feedback'),
  useToast: () => ({ enqueueToast: mockEnqueueToast }),
}));

const mockUseHasPermissionFlag = useHasPermissionFlag as jest.Mock;

const getWrapper =
  (store = createStore()) =>
  ({ children }: { children: ReactNode }) => (
    <JotaiProvider store={store}>{children}</JotaiProvider>
  );

describe('useEnterLayoutCustomizationMode', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseActiveNavigationMenuTab.mockReturnValue(null);
  });

  it('should return false and not enable customization mode when the user can update neither the navigation nor the record pages', () => {
    mockUseHasPermissionFlag.mockReturnValue(false);
    const store = createStore();
    const wrapper = getWrapper(store);

    const { result } = renderHook(() => useEnterLayoutCustomizationMode(), {
      wrapper,
    });

    const success = result.current.enterLayoutCustomizationMode();

    expect(success).toBe(false);
    expect(store.get(isLayoutCustomizationModeEnabledState.atom)).toBe(false);
  });

  it('should leave the navigation alone when the user can only update the record pages', () => {
    mockUseHasPermissionFlag.mockImplementation(
      (permissionFlag) =>
        permissionFlag === PermissionFlagType.RECORD_LAYOUT_UPDATE,
    );
    const store = createStore();
    const wrapper = getWrapper(store);

    store.set(isNavigationDrawerExpandedState.atom, false);

    const { result } = renderHook(() => useEnterLayoutCustomizationMode(), {
      wrapper,
    });

    const success = result.current.enterLayoutCustomizationMode();

    expect(success).toBe(true);
    expect(store.get(isLayoutCustomizationModeEnabledState.atom)).toBe(true);
    expect(store.get(navigationMenuItemsDraftState.atom)).toBeNull();
    expect(store.get(commandMenuItemsDraftState.atom)).toBeNull();
    expect(store.get(isNavigationDrawerExpandedState.atom)).toBe(false);
  });

  it('should return true and enable customization mode when the user can update the navigation and the record pages', () => {
    mockUseHasPermissionFlag.mockReturnValue(true);
    const store = createStore();
    const wrapper = getWrapper(store);

    store.set(metadataStoreState.atomFamily('navigationMenuItems'), {
      current: [],
      draft: [],
      status: 'up-to-date',
    });

    const { result } = renderHook(() => useEnterLayoutCustomizationMode(), {
      wrapper,
    });

    const success = result.current.enterLayoutCustomizationMode();

    expect(success).toBe(true);
    expect(store.get(isLayoutCustomizationModeEnabledState.atom)).toBe(true);
  });

  it('should expand a collapsed navigation drawer when entering customization mode', () => {
    mockUseHasPermissionFlag.mockReturnValue(true);
    const store = createStore();
    const wrapper = getWrapper(store);

    store.set(metadataStoreState.atomFamily('navigationMenuItems'), {
      current: [],
      draft: [],
      status: 'up-to-date',
    });
    store.set(isNavigationDrawerExpandedState.atom, false);

    const { result } = renderHook(() => useEnterLayoutCustomizationMode(), {
      wrapper,
    });

    result.current.enterLayoutCustomizationMode();

    expect(store.get(isNavigationDrawerExpandedState.atom)).toBe(true);
  });

  it('keeps the sidebar tab on screen when entering customization mode', () => {
    mockUseHasPermissionFlag.mockReturnValue(true);
    mockUseActiveNavigationMenuTab.mockReturnValue({ id: 'sales-tab-id' });
    const store = createStore();
    const wrapper = getWrapper(store);

    store.set(metadataStoreState.atomFamily('navigationMenuItems'), {
      current: [],
      draft: [],
      status: 'up-to-date',
    });

    const { result } = renderHook(() => useEnterLayoutCustomizationMode(), {
      wrapper,
    });

    result.current.enterLayoutCustomizationMode();

    expect(store.get(currentNavigationMenuTabIdState.atom)).toBe(
      'sales-tab-id',
    );
  });
});
