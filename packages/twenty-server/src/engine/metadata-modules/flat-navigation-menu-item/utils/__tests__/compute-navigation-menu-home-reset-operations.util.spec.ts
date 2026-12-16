import { STANDARD_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIERS } from 'twenty-shared/metadata';

import { type FlatNavigationMenuItem } from 'src/engine/metadata-modules/flat-navigation-menu-item/types/flat-navigation-menu-item.type';
import { computeNavigationMenuHomeResetOperations } from 'src/engine/metadata-modules/flat-navigation-menu-item/utils/compute-navigation-menu-home-reset-operations.util';
import { NavigationMenuItemType } from 'src/engine/metadata-modules/navigation-menu-item/enums/navigation-menu-item-type.enum';
import { dispatchIsActiveUpdateToAuthoredOverride } from 'src/engine/metadata-modules/overrides/utils/dispatch-is-active-update-to-authored-override.util';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';

const CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER = 'custom-application';
const STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER = 'standard-application';
const NOW = '2026-12-03T00:00:00.000Z';

const buildFlatNavigationMenuItem = (
  properties: Partial<FlatNavigationMenuItem> & { id: string },
): FlatNavigationMenuItem => ({
  type: NavigationMenuItemType.FOLDER,
  universalIdentifier: `${properties.id}-universal-identifier`,
  applicationId: CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
  applicationUniversalIdentifier: CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
  workspaceId: 'workspace-id',
  userWorkspaceId: null,
  targetRecordId: null,
  targetObjectMetadataId: null,
  targetObjectMetadataUniversalIdentifier: null,
  viewId: null,
  viewUniversalIdentifier: null,
  parentId: null,
  parentUniversalIdentifier: null,
  pageLayoutId: null,
  pageLayoutUniversalIdentifier: null,
  agentChatChannelId: null,
  agentChatChannelUniversalIdentifier: null,
  workflowId: null,
  workflowUniversalIdentifier: null,
  agentId: null,
  agentUniversalIdentifier: null,
  name: null,
  link: null,
  nativePageKey: null,
  builtInSectionKey: null,
  visibleItemLimit: null,
  conditionalAvailability: null,
  icon: null,
  color: null,
  position: 0,
  isActive: true,
  overrides: null,
  createdAt: NOW,
  updatedAt: NOW,
  ...properties,
});

const buildStandard = (
  properties: Partial<FlatNavigationMenuItem> & { id: string },
) =>
  buildFlatNavigationMenuItem({
    applicationUniversalIdentifier: STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
    ...properties,
  });

const hide = (navigationMenuItem: FlatNavigationMenuItem) =>
  dispatchIsActiveUpdateToAuthoredOverride({
    metadataName: 'navigationMenuItem',
    flatEntity: navigationMenuItem,
    isActive: false,
    authorUniversalIdentifier: CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
    workspaceCustomApplicationUniversalIdentifier:
      CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
  });

const isEffectivelyActive = (navigationMenuItem: FlatNavigationMenuItem) =>
  resolveEffectiveFlatEntity({
    metadataName: 'navigationMenuItem',
    flatEntity: navigationMenuItem,
  }).isActive;

const STANDARD_SECTION = buildStandard({
  id: 'workspace-section',
  type: NavigationMenuItemType.SECTION,
  name: 'Workspace',
  position: 0,
});
const STANDARD_OBJECT = buildStandard({
  id: 'companies',
  type: NavigationMenuItemType.OBJECT,
  parentId: STANDARD_SECTION.id,
  parentUniversalIdentifier: STANDARD_SECTION.universalIdentifier,
  position: 0,
});
const STANDARD_TAB = buildStandard({
  id: 'chats-tab',
  type: NavigationMenuItemType.TAB,
  name: 'Chats',
});
const STANDARD_TAB_SECTION = buildStandard({
  id: 'recent-chats',
  type: NavigationMenuItemType.SECTION,
  builtInSectionKey: 'aiChatRecents',
  parentId: STANDARD_TAB.id,
  parentUniversalIdentifier: STANDARD_TAB.universalIdentifier,
});
const STANDARD_NAVIGATION_MENU_ITEMS = [
  STANDARD_SECTION,
  STANDARD_OBJECT,
  STANDARD_TAB,
  STANDARD_TAB_SECTION,
];

const computeReset = (navigationMenuItems: FlatNavigationMenuItem[]) =>
  computeNavigationMenuHomeResetOperations({
    navigationMenuItems,
    standardNavigationMenuItems: STANDARD_NAVIGATION_MENU_ITEMS,
    workspaceCustomApplicationUniversalIdentifier:
      CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
    now: NOW,
  });

describe('computeNavigationMenuHomeResetOperations', () => {
  it('should leave an untouched sidebar alone', () => {
    expect(computeReset(STANDARD_NAVIGATION_MENU_ITEMS)).toEqual({
      flatEntityToDelete: [],
      flatEntityToUpdate: [],
    });
  });

  it('should bring back a hidden standard section of Home', () => {
    const { flatEntityToDelete, flatEntityToUpdate } = computeReset([
      hide(STANDARD_SECTION),
      STANDARD_OBJECT,
      STANDARD_TAB,
      STANDARD_TAB_SECTION,
    ]);

    expect(flatEntityToDelete).toEqual([]);
    expect(flatEntityToUpdate.map(({ id }) => id)).toEqual([
      STANDARD_SECTION.id,
    ]);
    expect(isEffectivelyActive(flatEntityToUpdate[0])).toBe(true);
  });

  it('should put a moved and renamed standard item back in its default place', () => {
    const customFolder = buildFlatNavigationMenuItem({
      id: 'custom-folder',
      parentId: STANDARD_SECTION.id,
    });
    const { flatEntityToDelete, flatEntityToUpdate } = computeReset([
      { ...STANDARD_SECTION, name: 'CRM', position: 4 },
      {
        ...STANDARD_OBJECT,
        parentId: customFolder.id,
        parentUniversalIdentifier: customFolder.universalIdentifier,
        position: 7,
      },
      customFolder,
      STANDARD_TAB,
      STANDARD_TAB_SECTION,
    ]);

    expect(flatEntityToDelete.map(({ id }) => id)).toEqual([customFolder.id]);
    expect(flatEntityToUpdate).toEqual([
      expect.objectContaining({
        id: STANDARD_SECTION.id,
        name: 'Workspace',
        position: 0,
      }),
      expect.objectContaining({
        id: STANDARD_OBJECT.id,
        parentId: STANDARD_SECTION.id,
        position: 0,
      }),
    ]);
  });

  it('should delete the custom items of Home with what they hold, deepest first', () => {
    const customSection = buildFlatNavigationMenuItem({
      id: 'custom-section',
      type: NavigationMenuItemType.SECTION,
    });
    const customLink = buildFlatNavigationMenuItem({
      id: 'custom-link',
      type: NavigationMenuItemType.LINK,
      parentId: customSection.id,
    });

    expect(
      computeReset([
        ...STANDARD_NAVIGATION_MENU_ITEMS,
        customSection,
        customLink,
      ]).flatEntityToDelete.map(({ id }) => id),
    ).toEqual([customLink.id, customSection.id]);
  });

  it('should keep the other tabs and the favorites as they are', () => {
    const customTab = buildFlatNavigationMenuItem({
      id: 'custom-tab',
      type: NavigationMenuItemType.TAB,
    });
    const customTabSection = buildFlatNavigationMenuItem({
      id: 'custom-tab-section',
      type: NavigationMenuItemType.SECTION,
      parentId: customTab.id,
    });
    const favorite = buildFlatNavigationMenuItem({
      id: 'favorite',
      userWorkspaceId: 'user-workspace-id',
    });

    expect(
      computeReset([
        ...STANDARD_NAVIGATION_MENU_ITEMS.filter(
          ({ id }) => id !== STANDARD_TAB.id,
        ),
        hide(STANDARD_TAB),
        customTab,
        customTabSection,
        favorite,
      ]),
    ).toEqual({ flatEntityToDelete: [], flatEntityToUpdate: [] });
  });

  it('should give the Home tab its default name and icon back', () => {
    const homeTab = buildStandard({
      id: 'home-tab',
      universalIdentifier:
        STANDARD_NAVIGATION_MENU_ITEM_UNIVERSAL_IDENTIFIERS.homeTab
          .universalIdentifier,
      type: NavigationMenuItemType.TAB,
      name: 'Home',
      icon: 'IconHome',
      position: -1,
    });

    const { flatEntityToDelete, flatEntityToUpdate } =
      computeNavigationMenuHomeResetOperations({
        navigationMenuItems: [
          { ...homeTab, name: 'Cockpit', icon: 'IconRocket' },
          ...STANDARD_NAVIGATION_MENU_ITEMS,
        ],
        standardNavigationMenuItems: [
          homeTab,
          ...STANDARD_NAVIGATION_MENU_ITEMS,
        ],
        workspaceCustomApplicationUniversalIdentifier:
          CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
        now: NOW,
      });

    expect(flatEntityToDelete).toEqual([]);
    expect(flatEntityToUpdate).toEqual([
      expect.objectContaining({
        id: homeTab.id,
        name: 'Home',
        icon: 'IconHome',
      }),
    ]);
  });

  it('should send a standard section of another tab back there when it was moved to Home', () => {
    const { flatEntityToUpdate } = computeReset([
      STANDARD_SECTION,
      STANDARD_OBJECT,
      STANDARD_TAB,
      {
        ...STANDARD_TAB_SECTION,
        parentId: null,
        parentUniversalIdentifier: null,
      },
    ]);

    expect(flatEntityToUpdate).toEqual([
      expect.objectContaining({
        id: STANDARD_TAB_SECTION.id,
        parentId: STANDARD_TAB.id,
      }),
    ]);
  });

  it('should keep in their tab the items added under a Home section moved there', () => {
    const customTab = buildFlatNavigationMenuItem({
      id: 'custom-tab',
      type: NavigationMenuItemType.TAB,
    });
    const customFolder = buildFlatNavigationMenuItem({
      id: 'custom-folder',
      parentId: STANDARD_SECTION.id,
      position: 3,
    });
    const customLink = buildFlatNavigationMenuItem({
      id: 'custom-link',
      type: NavigationMenuItemType.LINK,
      parentId: customFolder.id,
    });

    const { flatEntityToDelete, flatEntityToUpdate } = computeReset([
      {
        ...STANDARD_SECTION,
        parentId: customTab.id,
        parentUniversalIdentifier: customTab.universalIdentifier,
      },
      STANDARD_OBJECT,
      STANDARD_TAB,
      STANDARD_TAB_SECTION,
      customTab,
      customFolder,
      customLink,
    ]);

    expect(flatEntityToDelete).toEqual([]);
    expect(flatEntityToUpdate).toEqual([
      expect.objectContaining({ id: STANDARD_SECTION.id, parentId: null }),
      expect.objectContaining({
        id: customFolder.id,
        parentId: customTab.id,
        parentUniversalIdentifier: customTab.universalIdentifier,
        position: 3,
      }),
    ]);
  });
});
