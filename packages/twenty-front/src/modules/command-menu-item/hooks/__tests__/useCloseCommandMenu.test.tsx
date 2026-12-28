import { CommandMenuContext } from '@/command-menu-item/contexts/CommandMenuContext';
import { useCloseCommandMenu } from '@/command-menu-item/hooks/useCloseCommandMenu';
import { CommandMenuItemContainerType } from '@/command-menu-item/types/CommandMenuItemContainerType';
import { act, renderHook } from '@testing-library/react';
import { type ReactNode } from 'react';
import { ContextStorePageType } from 'twenty-shared/types';

const TEST_COMMAND_MENU_ID = 'test-cmd-menu-1';

const mockCloseSidePanelMenu = jest.fn();
const mockCloseDropdown = jest.fn();
const mockUseAvailableComponentInstanceId = jest.fn();

jest.mock(
  '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceId',
  () => ({
    useAvailableComponentInstanceId: () =>
      mockUseAvailableComponentInstanceId(),
  }),
);

jest.mock('@/side-panel/hooks/useSidePanelMenu', () => ({
  useSidePanelMenu: () => ({
    closeSidePanelMenu: mockCloseSidePanelMenu,
  }),
}));

jest.mock('@/ui/layout/dropdown/hooks/useCloseDropdown', () => ({
  useCloseDropdown: () => ({
    closeDropdown: mockCloseDropdown,
  }),
}));

const getWrapper =
  ({
    containerType,
    isInSidePanel = false,
  }: {
    containerType: CommandMenuItemContainerType;
    isInSidePanel?: boolean;
  }) =>
  ({ children }: { children: ReactNode }) => (
    <CommandMenuContext.Provider
      value={{
        containerType,
        displayType: 'button',
        commandMenuItems: [],
        commandMenuContextApi: {
          pageType: ContextStorePageType.Index,
          isInSidePanel,
          isInSplitView: false,
          panePosition: null,
          isDashboardPageLayoutInEditMode: false,
          isLayoutCustomizationModeEnabled: false,
          favoriteRecordIds: [],
          isSelectAll: false,
          hasAnySoftDeleteFilterOnView: false,
          numberOfSelectedRecords: 0,
          objectPermissions: {
            canCreateObjectRecords: false,
            canReadObjectRecords: false,
            canUpdateObjectRecords: false,
            canSoftDeleteObjectRecords: false,
            canDestroyObjectRecords: false,
            unreadableFields: [],
            uneditableFields: [],
            objectMetadataId: '',
            rowLevelPermissionPredicates: [],
            rowLevelPermissionPredicateGroups: [],
          },
          selectedRecords: [],
          currentRecord: null,
          currentRole: {
            universalIdentifier: null,
            readableObjectUniversalIdentifiers: [],
            updatableObjectUniversalIdentifiers: [],
          },
          currentWorkspaceMember: { id: null },
          device: 'DESKTOP',
          featureFlags: {},
          permissionFlags: {},
          targetObjectReadPermissions: {},
          targetObjectWritePermissions: {},
          canImpersonate: false,
          canAccessFullAdminPanel: false,
          objectMetadataItem: {},
          objectMetadataLabel: '',
          nativePageKey: null,
          coreObjectName: null,
          currentView: null,
        },
        isInPreviewMode: false,
      }}
    >
      {children}
    </CommandMenuContext.Provider>
  );

beforeEach(() => {
  jest.clearAllMocks();
  mockUseAvailableComponentInstanceId.mockReturnValue(TEST_COMMAND_MENU_ID);
});

describe('useCloseCommandMenu', () => {
  describe('when containerType is command-menu-list', () => {
    it('should call closeSidePanelMenu by default', () => {
      const wrapper = getWrapper({
        containerType: CommandMenuItemContainerType.CommandMenuList,
      });

      const { result } = renderHook(() => useCloseCommandMenu(), { wrapper });

      act(() => {
        result.current.closeCommandMenu();
      });

      expect(mockCloseSidePanelMenu).toHaveBeenCalledTimes(1);
      expect(mockCloseDropdown).not.toHaveBeenCalled();
    });

    it('should not call closeSidePanelMenu when closeSidePanelOnCommandMenuListExecution is false', () => {
      const wrapper = getWrapper({
        containerType: CommandMenuItemContainerType.CommandMenuList,
      });

      const { result } = renderHook(
        () =>
          useCloseCommandMenu({
            closeSidePanelOnCommandMenuListExecution: false,
          }),
        { wrapper },
      );

      act(() => {
        result.current.closeCommandMenu();
      });

      expect(mockCloseSidePanelMenu).not.toHaveBeenCalled();
      expect(mockCloseDropdown).not.toHaveBeenCalled();
    });

    it('should not call closeDropdown', () => {
      const wrapper = getWrapper({
        containerType: CommandMenuItemContainerType.CommandMenuList,
      });

      const { result } = renderHook(() => useCloseCommandMenu(), { wrapper });

      act(() => {
        result.current.closeCommandMenu();
      });

      expect(mockCloseDropdown).not.toHaveBeenCalled();
    });
  });

  describe('when containerType is index-page-dropdown', () => {
    it('should call closeDropdown with the correct dropdown id', () => {
      const wrapper = getWrapper({
        containerType: CommandMenuItemContainerType.IndexPageDropdown,
      });

      const { result } = renderHook(() => useCloseCommandMenu(), { wrapper });

      act(() => {
        result.current.closeCommandMenu();
      });

      expect(mockCloseDropdown).toHaveBeenCalledWith(
        `command-menu-dropdown-${TEST_COMMAND_MENU_ID}`,
      );
    });

    it('should not call closeSidePanelMenu', () => {
      const wrapper = getWrapper({
        containerType: CommandMenuItemContainerType.IndexPageDropdown,
      });

      const { result } = renderHook(() => useCloseCommandMenu(), { wrapper });

      act(() => {
        result.current.closeCommandMenu();
      });

      expect(mockCloseSidePanelMenu).not.toHaveBeenCalled();
    });
  });

  describe('when containerType is command-menu-show-page-dropdown', () => {
    it('should close the side panel dropdown', () => {
      const wrapper = getWrapper({
        containerType: CommandMenuItemContainerType.CommandMenuShowPageDropdown,
      });

      const { result } = renderHook(() => useCloseCommandMenu(), { wrapper });

      act(() => {
        result.current.closeCommandMenu();
      });

      expect(mockCloseDropdown).toHaveBeenCalledWith(
        `side-panel-command-menu-dropdown-${TEST_COMMAND_MENU_ID}`,
      );
    });

    it('should not call closeSidePanelMenu by default', () => {
      const wrapper = getWrapper({
        containerType: CommandMenuItemContainerType.CommandMenuShowPageDropdown,
      });

      const { result } = renderHook(() => useCloseCommandMenu(), { wrapper });

      act(() => {
        result.current.closeCommandMenu();
      });

      expect(mockCloseSidePanelMenu).not.toHaveBeenCalled();
    });

    it('should call closeSidePanelMenu when closeSidePanelOnShowPageOptionsExecution is true', () => {
      const wrapper = getWrapper({
        containerType: CommandMenuItemContainerType.CommandMenuShowPageDropdown,
      });

      const { result } = renderHook(
        () =>
          useCloseCommandMenu({
            closeSidePanelOnShowPageOptionsExecution: true,
          }),
        { wrapper },
      );

      act(() => {
        result.current.closeCommandMenu();
      });

      expect(mockCloseSidePanelMenu).toHaveBeenCalledTimes(1);
    });
  });

  describe('when isInSidePanel is true', () => {
    it('should close the index page dropdown it was opened from', () => {
      const wrapper = getWrapper({
        containerType: CommandMenuItemContainerType.IndexPageDropdown,
        isInSidePanel: true,
      });

      const { result } = renderHook(() => useCloseCommandMenu(), { wrapper });

      act(() => {
        result.current.closeCommandMenu();
      });

      expect(mockCloseDropdown).toHaveBeenCalledWith(
        `command-menu-dropdown-${TEST_COMMAND_MENU_ID}`,
      );
    });
  });

  describe('when no command menu instance is in context', () => {
    beforeEach(() => {
      mockUseAvailableComponentInstanceId.mockReturnValue(null);
    });

    it('should do nothing for a page header', () => {
      const wrapper = getWrapper({
        containerType: CommandMenuItemContainerType.StandalonePageHeader,
      });

      const { result } = renderHook(() => useCloseCommandMenu(), { wrapper });

      act(() => {
        result.current.closeCommandMenu();
      });

      expect(mockCloseDropdown).not.toHaveBeenCalled();
      expect(mockCloseSidePanelMenu).not.toHaveBeenCalled();
    });

    it('should throw for a dropdown', () => {
      const wrapper = getWrapper({
        containerType: CommandMenuItemContainerType.IndexPageDropdown,
      });

      expect(() =>
        renderHook(() => useCloseCommandMenu(), { wrapper }),
      ).toThrow('Instance id is not provided and cannot be found in context.');
    });
  });
});
