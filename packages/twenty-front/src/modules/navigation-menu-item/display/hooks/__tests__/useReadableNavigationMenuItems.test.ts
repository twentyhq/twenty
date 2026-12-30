import { renderHook } from '@testing-library/react';
import { NavigationMenuItemType } from 'twenty-shared/types';
import {
  FeatureFlagKey,
  type NavigationMenuItem,
  PermissionFlagType,
} from '~/generated-metadata/graphql';

import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { useReadableNavigationMenuItems } from '@/navigation-menu-item/display/hooks/useReadableNavigationMenuItems';
import { permissionFlagMapSelector } from '@/settings/roles/states/permissionFlagMapSelector';

let mockPermissionFlagMap: Partial<Record<PermissionFlagType, boolean>> = {};
let mockFeatureFlagsMap: Record<string, boolean> = {};
let mockIsLayoutCustomizationModeEnabled = false;

jest.mock('@/ui/utilities/state/jotai/hooks/useAtomStateValue', () => ({
  useAtomStateValue: (state: unknown) => {
    if (state === isLayoutCustomizationModeEnabledState) {
      return mockIsLayoutCustomizationModeEnabled;
    }

    return state === permissionFlagMapSelector ? mockPermissionFlagMap : [];
  },
}));
jest.mock('@/workspace/hooks/useWorkspaceFeatureFlagsMap', () => ({
  useWorkspaceFeatureFlagsMap: () => mockFeatureFlagsMap,
}));
jest.mock('@/object-record/hooks/useObjectPermissions', () => ({
  useObjectPermissions: () => ({ objectPermissionsByObjectMetadataId: {} }),
}));

const FOLDER: NavigationMenuItem = {
  id: 'folder',
  type: NavigationMenuItemType.FOLDER,
  name: 'New folder',
  position: 0,
  isActive: true,
  createdAt: '',
  updatedAt: '',
};

describe('useReadableNavigationMenuItems', () => {
  beforeEach(() => {
    mockPermissionFlagMap = {};
    mockFeatureFlagsMap = {};
    mockIsLayoutCustomizationModeEnabled = false;
  });

  it('keeps empty Favorites folders visible for renaming and adding items', () => {
    const folder = { ...FOLDER, userWorkspaceId: 'user-workspace' };
    const { result } = renderHook(() =>
      useReadableNavigationMenuItems({
        topLevelItems: [folder],
        folderChildrenById: new Map(),
      }),
    );
    expect(result.current.displayTopLevelItems).toEqual([folder]);
  });

  it('continues hiding empty workspace folders outside customization', () => {
    const { result } = renderHook(() =>
      useReadableNavigationMenuItems({
        topLevelItems: [FOLDER],
        folderChildrenById: new Map(),
      }),
    );
    expect(result.current.displayTopLevelItems).toEqual([]);
  });

  it('keeps the Favorites folder without exposing unreadable children', () => {
    const folder = { ...FOLDER, userWorkspaceId: 'user-workspace' };
    const unreadableItem = {
      ...FOLDER,
      id: 'object',
      parentId: folder.id,
      type: NavigationMenuItemType.OBJECT,
      targetObjectMetadataId: 'inaccessible',
    };
    const { result } = renderHook(() =>
      useReadableNavigationMenuItems({
        topLevelItems: [folder],
        folderChildrenById: new Map([[folder.id, [unreadableItem]]]),
      }),
    );
    expect(result.current.displayTopLevelItems).toEqual([folder]);
    expect(result.current.displayFolderChildrenById.get(folder.id)).toEqual([]);
  });

  it.each([
    { hasPermissions: false, expectedChildren: [] },
    { hasPermissions: true, expectedChildren: ['workflow', 'agent'] },
  ])(
    'shows workflow and agent pins only with their permissions ($hasPermissions)',
    ({ hasPermissions, expectedChildren }) => {
      mockPermissionFlagMap = {
        [PermissionFlagType.WORKFLOW_READ]: hasPermissions,
        [PermissionFlagType.AGENT_READ]: hasPermissions,
      };
      const children = [
        {
          ...FOLDER,
          id: 'workflow',
          parentId: FOLDER.id,
          type: NavigationMenuItemType.WORKFLOW,
          workflowId: 'workflow-id',
        },
        {
          ...FOLDER,
          id: 'agent',
          parentId: FOLDER.id,
          type: NavigationMenuItemType.AGENT,
          agentId: 'agent-id',
        },
      ];
      const { result } = renderHook(() =>
        useReadableNavigationMenuItems({
          topLevelItems: [FOLDER],
          folderChildrenById: new Map([[FOLDER.id, children]]),
        }),
      );

      expect(
        result.current.displayFolderChildrenById
          .get(FOLDER.id)
          ?.map((item) => item.id),
      ).toEqual(expectedChildren);
      expect(result.current.displayTopLevelItems).toEqual(
        hasPermissions ? [FOLDER] : [],
      );
    },
  );

  it.each([
    { isCustomizing: false, isFlagOn: false, expectedIds: [] },
    { isCustomizing: false, isFlagOn: true, expectedIds: ['functions'] },
    { isCustomizing: true, isFlagOn: false, expectedIds: [] },
    { isCustomizing: true, isFlagOn: true, expectedIds: ['functions'] },
  ])(
    'follows the feature flag of a native page (customizing: $isCustomizing, flag: $isFlagOn)',
    ({ isCustomizing, isFlagOn, expectedIds }) => {
      mockIsLayoutCustomizationModeEnabled = isCustomizing;
      mockFeatureFlagsMap = {
        [FeatureFlagKey.IS_FUNCTIONS_PAGE_ENABLED]: isFlagOn,
      };
      mockPermissionFlagMap = {
        [PermissionFlagType.LOGIC_FUNCTION_READ]: true,
      };
      const functionsItem = {
        ...FOLDER,
        id: 'functions',
        parentId: FOLDER.id,
        type: NavigationMenuItemType.NATIVE_PAGE,
        nativePageKey: 'functions',
      };
      const { result } = renderHook(() =>
        useReadableNavigationMenuItems({
          topLevelItems: [FOLDER],
          folderChildrenById: new Map([[FOLDER.id, [functionsItem]]]),
        }),
      );

      expect(
        result.current.displayFolderChildrenById
          .get(FOLDER.id)
          ?.map((item) => item.id),
      ).toEqual(expectedIds);
    },
  );
});
