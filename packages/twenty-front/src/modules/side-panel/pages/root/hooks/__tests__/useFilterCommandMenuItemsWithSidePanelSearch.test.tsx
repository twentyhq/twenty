import { renderHook } from '@testing-library/react';
import { EMPTY_COMMAND_MENU_CONTEXT_API } from '@/command-menu-item/constants/EmptyCommandMenuContextApi';
import { useFilterCommandMenuItemsWithSidePanelSearch } from '@/side-panel/pages/root/hooks/useFilterCommandMenuItemsWithSidePanelSearch';
import {
  CommandMenuItemAvailabilityType,
  EngineComponentKey,
  type CommandMenuItemFieldsFragment,
} from '~/generated-metadata/graphql';
import { type CommandMenuContextApi } from 'twenty-shared/types';

const MOCK_CONTEXT_API: CommandMenuContextApi = {
  ...EMPTY_COMMAND_MENU_CONTEXT_API,
  objectMetadataItem: { id: '', nameSingular: '', namePlural: '' },
};

const buildMockItem = (
  overrides: Partial<CommandMenuItemFieldsFragment>,
): CommandMenuItemFieldsFragment => ({
  __typename: 'CommandMenuItem',
  universalIdentifier: null,
  applicationId: null,
  coreWorkflowVersionId: null,
  conditionalPinnedExpression: null,
  conditionalAvailability: null,
  conditionalPinned: null,
  navigationTargetObjectMetadataId: null,
  pageLayoutId: null,
  id: 'default-id',
  workflowVersionId: null,
  frontComponentId: null,
  frontComponent: null,
  engineComponentKey: EngineComponentKey.ADD_TO_FAVORITES,
  label: 'Default',
  icon: null,
  shortLabel: null,
  position: 0,
  isPinned: false,
  hotKeys: null,
  conditionalAvailabilityExpression: null,
  availabilityType: CommandMenuItemAvailabilityType.GLOBAL,
  availabilityObjectMetadataId: null,
  availabilityCoreObjectName: null,
  payload: null,
  isActive: true,
  ...overrides,
});

describe('useFilterCommandMenuItemsWithSidePanelSearch', () => {
  const mockCommandMenuItems: CommandMenuItemFieldsFragment[] = [
    buildMockItem({
      id: 'command-menu-item-1',
      label: 'Create Record',
      hotKeys: ['c', 'r'],
    }),
    buildMockItem({
      id: 'command-menu-item-2',
      label: 'Delete Record',
      availabilityType: CommandMenuItemAvailabilityType.RECORD_SELECTION,
      position: 2,
      hotKeys: ['d', 'e', 'l'],
    }),
    buildMockItem({
      id: 'command-menu-item-3',
      label: 'Update Record',
      position: 3,
    }),
  ];

  it('should return all command menu items when search is empty', () => {
    const { result } = renderHook(() =>
      useFilterCommandMenuItemsWithSidePanelSearch({
        sidePanelSearch: '',
        commandMenuContextApi: MOCK_CONTEXT_API,
      }),
    );

    const filtered =
      result.current.filterCommandMenuItemsWithSidePanelSearch(
        mockCommandMenuItems,
      );

    expect(filtered).toEqual(mockCommandMenuItems);
  });

  it('should filter command menu items by label', () => {
    const { result } = renderHook(() =>
      useFilterCommandMenuItemsWithSidePanelSearch({
        sidePanelSearch: 'Create',
        commandMenuContextApi: MOCK_CONTEXT_API,
      }),
    );

    const filtered =
      result.current.filterCommandMenuItemsWithSidePanelSearch(
        mockCommandMenuItems,
      );

    expect(filtered).toHaveLength(1);
    expect(filtered[0].id).toBe('command-menu-item-1');
  });

  it('should filter command menu items by hotkeys', () => {
    const { result } = renderHook(() =>
      useFilterCommandMenuItemsWithSidePanelSearch({
        sidePanelSearch: 'del',
        commandMenuContextApi: MOCK_CONTEXT_API,
      }),
    );

    const filtered =
      result.current.filterCommandMenuItemsWithSidePanelSearch(
        mockCommandMenuItems,
      );

    expect(filtered).toHaveLength(1);
    expect(filtered[0].id).toBe('command-menu-item-2');
  });

  it('should return empty array when no command menu items match', () => {
    const { result } = renderHook(() =>
      useFilterCommandMenuItemsWithSidePanelSearch({
        sidePanelSearch: 'xyz',
        commandMenuContextApi: MOCK_CONTEXT_API,
      }),
    );

    const filtered =
      result.current.filterCommandMenuItemsWithSidePanelSearch(
        mockCommandMenuItems,
      );

    expect(filtered).toEqual([]);
  });

  it('should match command menu items by either label or hotkeys', () => {
    const { result } = renderHook(() =>
      useFilterCommandMenuItemsWithSidePanelSearch({
        sidePanelSearch: 'Record',
        commandMenuContextApi: MOCK_CONTEXT_API,
      }),
    );

    const filtered =
      result.current.filterCommandMenuItemsWithSidePanelSearch(
        mockCommandMenuItems,
      );

    expect(filtered).toHaveLength(3);
  });

  it('should match settings Go to commands by their Settings subtitle', () => {
    const settingsGoToCommandMenuItems = [
      buildMockItem({
        id: 'go-to-settings-experience',
        label: 'Go to Experience',
        engineComponentKey: EngineComponentKey.NAVIGATION,
        payload: {
          __typename: 'PathCommandMenuItemPayload',
          path: '/settings/experience',
        },
      }),
      buildMockItem({
        id: 'go-to-people',
        label: 'Go to People',
        engineComponentKey: EngineComponentKey.NAVIGATION,
        payload: { __typename: 'PathCommandMenuItemPayload', path: '/people' },
      }),
    ];

    const { result } = renderHook(() =>
      useFilterCommandMenuItemsWithSidePanelSearch({
        sidePanelSearch: 'experience settings',
        commandMenuContextApi: MOCK_CONTEXT_API,
      }),
    );

    const filtered = result.current.filterCommandMenuItemsWithSidePanelSearch(
      settingsGoToCommandMenuItems,
    );

    expect(filtered.map((item) => item.id)).toEqual([
      'go-to-settings-experience',
    ]);
  });
});
