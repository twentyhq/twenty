import { NavigationMenuItemType } from 'twenty-shared/types';

import { AUTOMATIONS_NAVIGATION_MENU_ITEMS } from 'src/database/commands/upgrade-version-command/2-77/constants/automations-navigation-menu-items.constant';
import { buildFunctionsNavigationMenuItemOperations } from 'src/database/commands/upgrade-version-command/2-77/utils/build-functions-navigation-menu-item-operations.util';
import { type FlatNavigationMenuItem } from 'src/engine/metadata-modules/flat-navigation-menu-item/types/flat-navigation-menu-item.type';

const buildItem = (
  item: Partial<FlatNavigationMenuItem>,
): FlatNavigationMenuItem => ({
  id: 'item',
  universalIdentifier: 'item',
  type: NavigationMenuItemType.OBJECT,
  nativePageKey: null,
  parentId: null,
  parentUniversalIdentifier: null,
  position: 0,
  name: null,
  icon: null,
  color: null,
  link: null,
  builtInSectionKey: null,
  visibleItemLimit: null,
  conditionalAvailability: null,
  isActive: true,
  overrides: null,
  userWorkspaceId: null,
  targetRecordId: null,
  targetObjectMetadataId: null,
  targetObjectMetadataUniversalIdentifier: null,
  viewId: null,
  viewUniversalIdentifier: null,
  pageLayoutId: null,
  pageLayoutUniversalIdentifier: null,
  agentChatChannelId: null,
  agentChatChannelUniversalIdentifier: null,
  workflowId: null,
  workflowUniversalIdentifier: null,
  agentId: null,
  agentUniversalIdentifier: null,
  workspaceId: 'workspace',
  applicationId: 'standard-app',
  applicationUniversalIdentifier: 'standard-app-uid',
  createdAt: '2026-12-29T00:00:00.000Z',
  updatedAt: '2026-12-29T00:00:00.000Z',
  ...item,
});

const section = buildItem({
  id: 'section',
  universalIdentifier:
    AUTOMATIONS_NAVIGATION_MENU_ITEMS.workspaceSectionUniversalIdentifier,
  type: NavigationMenuItemType.SECTION,
});

const folder = buildItem({
  id: 'folder',
  universalIdentifier:
    AUTOMATIONS_NAVIGATION_MENU_ITEMS.folder.universalIdentifier,
  type: NavigationMenuItemType.FOLDER,
  name: 'Automations',
  parentId: 'section',
  position: 6,
});

const workflows = buildItem({
  id: 'workflows',
  universalIdentifier:
    AUTOMATIONS_NAVIGATION_MENU_ITEMS.workflowsUniversalIdentifier,
  type: NavigationMenuItemType.NATIVE_PAGE,
  nativePageKey: 'workflows',
  parentId: 'folder',
  position: 0,
});

const workflowRuns = buildItem({
  id: 'runs',
  universalIdentifier:
    AUTOMATIONS_NAVIGATION_MENU_ITEMS.workflowRunsUniversalIdentifier,
  parentId: 'folder',
  position: 1,
});

const agents = buildItem({
  id: 'agents',
  universalIdentifier:
    AUTOMATIONS_NAVIGATION_MENU_ITEMS.agentsUniversalIdentifier,
  type: NavigationMenuItemType.NATIVE_PAGE,
  nativePageKey: 'agents',
  parentId: 'folder',
  position: 2,
});

const build = (navigationMenuItems: FlatNavigationMenuItem[]) =>
  buildFunctionsNavigationMenuItemOperations({
    navigationMenuItems,
    functionsNavigationMenuItemId: 'functions',
    ownerApplication: {
      id: 'standard-app',
      universalIdentifier: 'standard-app-uid',
    },
    workspaceId: 'workspace',
    now: '2026-12-29T00:00:00.000Z',
  });

describe('buildFunctionsNavigationMenuItemOperations', () => {
  it('should leave Agents, Workflows and Functions in the untouched folder', () => {
    const { flatEntityToCreate, flatEntityToDelete, flatEntityToUpdate } =
      build([section, folder, workflows, workflowRuns, agents]);

    expect(flatEntityToDelete.map(({ id }) => id)).toEqual(['runs']);
    expect(
      [...flatEntityToUpdate, ...flatEntityToCreate]
        .sort((first, second) => first.position - second.position)
        .map(({ id }) => id),
    ).toEqual(['agents', 'workflows', 'functions']);
    expect(flatEntityToCreate).toMatchObject([
      {
        type: NavigationMenuItemType.NATIVE_PAGE,
        nativePageKey: 'functions',
        parentId: 'folder',
        applicationId: 'standard-app',
      },
    ]);
  });

  it.each([
    [
      'renamed',
      [{ ...folder, name: 'Ops' }, workflows, workflowRuns, agents],
      3,
    ],
    [
      'reordered',
      [
        folder,
        { ...workflows, position: 5 },
        workflowRuns,
        agents,
      ],
      6,
    ],
    [
      'given an extra item',
      [
        folder,
        workflows,
        workflowRuns,
        agents,
        buildItem({
          id: 'extra',
          universalIdentifier: 'extra',
          parentId: 'folder',
          position: 3,
        }),
      ],
      4,
    ],
    [
      'with a hidden item',
      [
        folder,
        workflows,
        {
          ...workflowRuns,
          overrides: { isActive: false },
        },
        agents,
      ],
      3,
    ],
  ])(
    'should keep the items of a folder %s and add Functions at its end',
    (_customization, items, expectedPosition) => {
      const operations = build([section, ...items]);

      expect(operations.flatEntityToDelete).toEqual([]);
      expect(operations.flatEntityToUpdate).toEqual([]);
      expect(operations.flatEntityToCreate).toMatchObject([
        { parentId: 'folder', position: expectedPosition },
      ]);
    },
  );

  it('should add Functions at the end of the workspace section without a folder', () => {
    const { flatEntityToCreate } = build([
      section,
      buildItem({ id: 'people', parentId: 'section', position: 4 }),
    ]);

    expect(flatEntityToCreate).toMatchObject([
      { parentId: 'section', position: 5 },
    ]);
  });

  it('should add Functions to the workspace section when Automations is a page', () => {
    const operations = build([
      section,
      {
        ...folder,
        type: NavigationMenuItemType.NATIVE_PAGE,
        nativePageKey: 'workflows',
        name: null,
      },
    ]);

    expect(operations.flatEntityToDelete).toEqual([]);
    expect(operations.flatEntityToUpdate).toEqual([]);
    expect(operations.flatEntityToCreate).toMatchObject([
      { parentId: 'section', position: 7 },
    ]);
  });

  it('should change nothing when the workspace already has Functions', () => {
    expect(
      build([
        section,
        folder,
        workflows,
        workflowRuns,
        agents,
        buildItem({
          id: 'pinned-functions',
          universalIdentifier: 'pinned-functions',
          nativePageKey: 'functions',
        }),
      ]),
    ).toEqual({
      flatEntityToCreate: [],
      flatEntityToDelete: [],
      flatEntityToUpdate: [],
    });
  });

  it('should ignore personal items', () => {
    const { flatEntityToCreate } = build([
      section,
      folder,
      workflows,
      workflowRuns,
      agents,
      buildItem({
        id: 'favorite-functions',
        nativePageKey: 'functions',
        userWorkspaceId: 'member',
      }),
    ]);

    expect(flatEntityToCreate).toHaveLength(1);
  });
});
