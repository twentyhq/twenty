import { v7 } from 'uuid';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatNavigationMenuItemMaps } from 'src/engine/metadata-modules/flat-navigation-menu-item/types/flat-navigation-menu-item-maps.type';
import { type FlatNavigationMenuItem } from 'src/engine/metadata-modules/flat-navigation-menu-item/types/flat-navigation-menu-item.type';
import { addFlatNavigationMenuItemToMapsAndUpdateIndex } from 'src/engine/metadata-modules/flat-navigation-menu-item/utils/add-flat-navigation-menu-item-to-maps-and-update-index.util';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { NavigationMenuItemType } from 'src/engine/metadata-modules/navigation-menu-item/enums/navigation-menu-item-type.enum';
import {
  STANDARD_NAVIGATION_MENU_ITEM_DEFAULT_COLORS,
  STANDARD_NAVIGATION_MENU_ITEMS,
} from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-navigation-menu-item.constant';
import { createStandardNavigationMenuItemFlatMetadata } from 'src/engine/workspace-manager/twenty-standard-application/utils/navigation-menu-item/create-standard-navigation-menu-item-flat-metadata.util';
import {
  createStandardNavigationMenuItemFolderFlatMetadata,
  createStandardNavigationMenuItemFolderItemFlatMetadata,
} from 'src/engine/workspace-manager/twenty-standard-application/utils/navigation-menu-item/create-standard-navigation-menu-item-folder-flat-metadata.util';
import { createStandardNavigationMenuItemSectionFlatMetadata } from 'src/engine/workspace-manager/twenty-standard-application/utils/navigation-menu-item/create-standard-navigation-menu-item-section-flat-metadata.util';

const FLAT_NAVIGATION_MENU_ITEM_NAMES = [
  'allCompanies',
  'allDashboards',
  'allNotes',
  'allOpportunities',
  'allPeople',
  'allTasks',
] as const;

const HOME_BUILT_IN_SECTION_NAMES = [
  'inboxSection',
  'favoritesSection',
] as const;

const CHATS_TAB_SECTION_NAMES = [
  'chatsTabChannels',
  'chatsTabDirectMessages',
  'chatsTabRecentChats',
] as const;

const FOLDERS = [
  {
    folderName: 'automationsFolder',
    itemNames: [
      'automationsFolderAllAgents',
      'automationsFolderAllWorkflows',
      'automationsFolderAllFunctions',
      'automationsFolderAllWebhooks',
    ],
  },
  {
    folderName: 'campaignsFolder',
    itemNames: ['allMessageCampaigns', 'allMessageLists'],
  },
] as const;

export const buildStandardFlatNavigationMenuItemMaps = ({
  now,
  workspaceId,
  twentyStandardApplicationId,
  dependencyFlatEntityMaps: { flatViewMaps },
}: {
  now: string;
  workspaceId: string;
  twentyStandardApplicationId: string;
  dependencyFlatEntityMaps: {
    flatViewMaps: FlatEntityMaps<FlatView>;
  };
}): FlatNavigationMenuItemMaps => {
  const flatNavigationMenuItemMaps: FlatNavigationMenuItemMaps = {
    ...createEmptyFlatEntityMaps(),
    byUserWorkspaceIdAndParentId: {},
  };

  const addBuiltInSection = ({
    sectionName,
    parent,
  }: {
    sectionName:
      | (typeof HOME_BUILT_IN_SECTION_NAMES)[number]
      | (typeof CHATS_TAB_SECTION_NAMES)[number];
    parent?: FlatNavigationMenuItem;
  }) => {
    const sectionDefinition = STANDARD_NAVIGATION_MENU_ITEMS[sectionName];

    addFlatNavigationMenuItemToMapsAndUpdateIndex({
      flatNavigationMenuItem:
        createStandardNavigationMenuItemSectionFlatMetadata({
          universalIdentifier: sectionDefinition.universalIdentifier,
          name: null,
          builtInSectionKey: sectionDefinition.builtInSectionKey,
          visibleItemLimit:
            'visibleItemLimit' in sectionDefinition
              ? sectionDefinition.visibleItemLimit
              : null,
          position: sectionDefinition.position,
          parent,
          navigationMenuItemId: v7(),
          workspaceId,
          twentyStandardApplicationId,
          now,
        }),
      flatNavigationMenuItemMaps,
    });
  };

  for (const sectionName of HOME_BUILT_IN_SECTION_NAMES) {
    addBuiltInSection({ sectionName });
  }

  const homeTabDefinition = STANDARD_NAVIGATION_MENU_ITEMS.homeTab;

  addFlatNavigationMenuItemToMapsAndUpdateIndex({
    flatNavigationMenuItem: {
      ...createStandardNavigationMenuItemFolderFlatMetadata({
        universalIdentifier: homeTabDefinition.universalIdentifier,
        name: homeTabDefinition.name,
        icon: homeTabDefinition.icon,
        color: null,
        position: homeTabDefinition.position,
        navigationMenuItemId: v7(),
        workspaceId,
        twentyStandardApplicationId,
        now,
      }),
      type: NavigationMenuItemType.TAB,
    },
    flatNavigationMenuItemMaps,
  });

  const chatsTabDefinition = STANDARD_NAVIGATION_MENU_ITEMS.chatsTab;
  const chatsTab: FlatNavigationMenuItem = {
    ...createStandardNavigationMenuItemFolderFlatMetadata({
      universalIdentifier: chatsTabDefinition.universalIdentifier,
      name: chatsTabDefinition.name,
      icon: chatsTabDefinition.icon,
      color: null,
      position: chatsTabDefinition.position,
      navigationMenuItemId: v7(),
      workspaceId,
      twentyStandardApplicationId,
      now,
    }),
    type: NavigationMenuItemType.TAB,
  };

  addFlatNavigationMenuItemToMapsAndUpdateIndex({
    flatNavigationMenuItem: chatsTab,
    flatNavigationMenuItemMaps,
  });

  for (const sectionName of CHATS_TAB_SECTION_NAMES) {
    addBuiltInSection({ sectionName, parent: chatsTab });
  }

  const workspaceSectionDefinition =
    STANDARD_NAVIGATION_MENU_ITEMS.workspaceSection;
  const workspaceSection = createStandardNavigationMenuItemSectionFlatMetadata({
    universalIdentifier: workspaceSectionDefinition.universalIdentifier,
    name: workspaceSectionDefinition.name,
    position: workspaceSectionDefinition.position,
    navigationMenuItemId: v7(),
    workspaceId,
    twentyStandardApplicationId,
    now,
  });

  addFlatNavigationMenuItemToMapsAndUpdateIndex({
    flatNavigationMenuItem: workspaceSection,
    flatNavigationMenuItemMaps,
  });

  for (const navigationMenuItemName of FLAT_NAVIGATION_MENU_ITEM_NAMES) {
    const navigationMenuItemDefinition =
      STANDARD_NAVIGATION_MENU_ITEMS[navigationMenuItemName];

    const flatNavigationMenuItem = createStandardNavigationMenuItemFlatMetadata(
      {
        workspaceId,
        navigationMenuItemName,
        viewUniversalIdentifier:
          navigationMenuItemDefinition.viewUniversalIdentifier,
        position: navigationMenuItemDefinition.position,
        navigationMenuItemId: v7(),
        parent: workspaceSection,
        dependencyFlatEntityMaps: {
          flatViewMaps,
        },
        twentyStandardApplicationId,
        now,
      },
    );

    addFlatNavigationMenuItemToMapsAndUpdateIndex({
      flatNavigationMenuItem,
      flatNavigationMenuItemMaps,
    });
  }

  for (const { folderName, itemNames } of FOLDERS) {
    const folderDefinition = STANDARD_NAVIGATION_MENU_ITEMS[folderName];
    const folderId = v7();
    const folder = createStandardNavigationMenuItemFolderFlatMetadata({
      universalIdentifier: folderDefinition.universalIdentifier,
      name: folderDefinition.name,
      icon: folderDefinition.icon,
      color: STANDARD_NAVIGATION_MENU_ITEM_DEFAULT_COLORS[folderName] ?? null,
      position: folderDefinition.position,
      navigationMenuItemId: folderId,
      parent: workspaceSection,
      workspaceId,
      twentyStandardApplicationId,
      now,
    });

    addFlatNavigationMenuItemToMapsAndUpdateIndex({
      flatNavigationMenuItem: folder,
      flatNavigationMenuItemMaps,
    });

    for (const folderItemName of itemNames) {
      const folderItemDefinition =
        STANDARD_NAVIGATION_MENU_ITEMS[folderItemName];

      const folderItem = createStandardNavigationMenuItemFolderItemFlatMetadata(
        {
          ...folderItemDefinition,
          folderId,
          navigationMenuItemId: v7(),
          workspaceId,
          twentyStandardApplicationId,
          dependencyFlatEntityMaps: {
            flatViewMaps,
          },
          now,
        },
      );

      addFlatNavigationMenuItemToMapsAndUpdateIndex({
        flatNavigationMenuItem: folderItem,
        flatNavigationMenuItemMaps,
      });
    }
  }

  return flatNavigationMenuItemMaps;
};
