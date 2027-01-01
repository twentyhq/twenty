import { NavigationMenuItemType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { AUTOMATIONS_NAVIGATION_MENU_ITEMS } from 'src/database/commands/upgrade-version-command/2-77/constants/automations-navigation-menu-items.constant';
import { type FlatNavigationMenuItem } from 'src/engine/metadata-modules/flat-navigation-menu-item/types/flat-navigation-menu-item.type';

const {
  folder: AUTOMATIONS_FOLDER,
  workspaceSectionUniversalIdentifier,
  workflowsUniversalIdentifier,
  workflowRunsUniversalIdentifier,
  agentsUniversalIdentifier,
  functionsUniversalIdentifier,
} = AUTOMATIONS_NAVIGATION_MENU_ITEMS;

const UNTOUCHED_FOLDER_CHILDREN_IN_ORDER = [
  workflowsUniversalIdentifier,
  workflowRunsUniversalIdentifier,
  agentsUniversalIdentifier,
];

const POSITION_BY_KEPT_CHILD_UNIVERSAL_IDENTIFIER: Record<string, number> = {
  [agentsUniversalIdentifier]: 0,
  [workflowsUniversalIdentifier]: 1,
};

const FUNCTIONS_POSITION_IN_UNTOUCHED_FOLDER = 2;

const isUntouchedAutomationsFolder = ({
  folder,
  children,
}: {
  folder: FlatNavigationMenuItem;
  children: FlatNavigationMenuItem[];
}): boolean =>
  folder.name === AUTOMATIONS_FOLDER.name &&
  [folder, ...children].every(({ overrides }) => !isDefined(overrides)) &&
  [...children]
    .sort((first, second) => first.position - second.position)
    .map(({ universalIdentifier }) => universalIdentifier)
    .join() === UNTOUCHED_FOLDER_CHILDREN_IN_ORDER.join();

const computePositionAfterLast = (siblings: FlatNavigationMenuItem[]): number =>
  Math.max(-1, ...siblings.map(({ position }) => position)) + 1;

export const buildFunctionsNavigationMenuItemOperations = ({
  navigationMenuItems,
  functionsNavigationMenuItemId,
  ownerApplication,
  workspaceId,
  now,
}: {
  navigationMenuItems: FlatNavigationMenuItem[];
  functionsNavigationMenuItemId: string;
  ownerApplication: { id: string; universalIdentifier: string };
  workspaceId: string;
  now: string;
}): {
  flatEntityToCreate: FlatNavigationMenuItem[];
  flatEntityToDelete: FlatNavigationMenuItem[];
  flatEntityToUpdate: FlatNavigationMenuItem[];
} => {
  const workspaceNavigationMenuItems = navigationMenuItems.filter(
    ({ userWorkspaceId }) => !isDefined(userWorkspaceId),
  );

  const hasFunctionsNavigationMenuItem = workspaceNavigationMenuItems.some(
    ({ universalIdentifier, nativePageKey }) =>
      universalIdentifier === functionsUniversalIdentifier ||
      nativePageKey === 'functions',
  );

  if (hasFunctionsNavigationMenuItem) {
    return {
      flatEntityToCreate: [],
      flatEntityToDelete: [],
      flatEntityToUpdate: [],
    };
  }

  const findContainer = (
    searchedUniversalIdentifier: string,
    searchedType: NavigationMenuItemType,
  ) =>
    workspaceNavigationMenuItems.find(
      ({ universalIdentifier, type }) =>
        universalIdentifier === searchedUniversalIdentifier &&
        type === searchedType,
    );

  // In older workspaces this identifier is the Workflows page, which cannot hold items
  const folder = findContainer(
    AUTOMATIONS_FOLDER.universalIdentifier,
    NavigationMenuItemType.FOLDER,
  );
  const parent =
    folder ??
    findContainer(
      workspaceSectionUniversalIdentifier,
      NavigationMenuItemType.SECTION,
    );
  const siblings = workspaceNavigationMenuItems.filter(
    ({ parentId }) => parentId === (parent?.id ?? null),
  );

  const isFolderUntouched =
    isDefined(folder) &&
    isUntouchedAutomationsFolder({ folder, children: siblings });

  const functionsNavigationMenuItem: FlatNavigationMenuItem = {
    id: functionsNavigationMenuItemId,
    universalIdentifier: functionsUniversalIdentifier,
    type: NavigationMenuItemType.NATIVE_PAGE,
    nativePageKey: 'functions',
    parentId: parent?.id ?? null,
    parentUniversalIdentifier: parent?.universalIdentifier ?? null,
    position: isFolderUntouched
      ? FUNCTIONS_POSITION_IN_UNTOUCHED_FOLDER
      : computePositionAfterLast(siblings),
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
    workspaceId,
    applicationId: ownerApplication.id,
    applicationUniversalIdentifier: ownerApplication.universalIdentifier,
    createdAt: now,
    updatedAt: now,
  };

  if (!isFolderUntouched) {
    return {
      flatEntityToCreate: [functionsNavigationMenuItem],
      flatEntityToDelete: [],
      flatEntityToUpdate: [],
    };
  }

  return {
    flatEntityToCreate: [functionsNavigationMenuItem],
    flatEntityToDelete: siblings.filter(
      ({ universalIdentifier }) =>
        universalIdentifier === workflowRunsUniversalIdentifier,
    ),
    flatEntityToUpdate: siblings.flatMap((sibling) => {
      const position =
        POSITION_BY_KEPT_CHILD_UNIVERSAL_IDENTIFIER[
          sibling.universalIdentifier
        ];

      return isDefined(position)
        ? [{ ...sibling, position, updatedAt: now }]
        : [];
    }),
  };
};
