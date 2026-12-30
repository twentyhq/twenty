import { NavigationMenuItemType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { AUTOMATIONS_NAVIGATION_MENU_ITEMS } from 'src/database/commands/upgrade-version-command/2-77/constants/automations-navigation-menu-items.constant';
import { type FlatNavigationMenuItem } from 'src/engine/metadata-modules/flat-navigation-menu-item/types/flat-navigation-menu-item.type';
import { STANDARD_NAVIGATION_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-navigation-menu-item.constant';

const { folder: AUTOMATIONS_FOLDER, workspaceSectionUniversalIdentifier } =
  AUTOMATIONS_NAVIGATION_MENU_ITEMS;

const webhooksUniversalIdentifier =
  STANDARD_NAVIGATION_MENU_ITEMS.automationsFolderAllWebhooks
    .universalIdentifier;

export const buildWebhooksNavigationMenuItemsToCreate = ({
  navigationMenuItems,
  webhooksNavigationMenuItemId,
  ownerApplication,
  workspaceId,
  now,
}: {
  navigationMenuItems: FlatNavigationMenuItem[];
  webhooksNavigationMenuItemId: string;
  ownerApplication: { id: string; universalIdentifier: string };
  workspaceId: string;
  now: string;
}): FlatNavigationMenuItem[] => {
  const workspaceNavigationMenuItems = navigationMenuItems.filter(
    ({ userWorkspaceId }) => !isDefined(userWorkspaceId),
  );

  const hasWebhooksNavigationMenuItem = workspaceNavigationMenuItems.some(
    ({ universalIdentifier, nativePageKey }) =>
      universalIdentifier === webhooksUniversalIdentifier ||
      nativePageKey === 'webhooks',
  );

  if (hasWebhooksNavigationMenuItem) {
    return [];
  }

  const findContainer = ({
    containerUniversalIdentifier,
    containerType,
  }: {
    containerUniversalIdentifier: string;
    containerType: NavigationMenuItemType;
  }) =>
    workspaceNavigationMenuItems.find(
      ({ universalIdentifier, type }) =>
        universalIdentifier === containerUniversalIdentifier &&
        type === containerType,
    );

  // In older workspaces this identifier is the Workflows page, which cannot hold items
  const automationsFolder = findContainer({
    containerUniversalIdentifier: AUTOMATIONS_FOLDER.universalIdentifier,
    containerType: NavigationMenuItemType.FOLDER,
  });
  const parent =
    automationsFolder ??
    findContainer({
      containerUniversalIdentifier: workspaceSectionUniversalIdentifier,
      containerType: NavigationMenuItemType.SECTION,
    });
  const siblings = workspaceNavigationMenuItems.filter(
    ({ parentId }) => parentId === (parent?.id ?? null),
  );

  const lastSiblingPosition = Math.max(
    -1,
    ...siblings.map(({ position }) => position),
  );

  return [
    {
      id: webhooksNavigationMenuItemId,
      universalIdentifier: webhooksUniversalIdentifier,
      type: NavigationMenuItemType.NATIVE_PAGE,
      nativePageKey: 'webhooks',
      parentId: parent?.id ?? null,
      parentUniversalIdentifier: parent?.universalIdentifier ?? null,
      position: lastSiblingPosition + 1,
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
      },
  ];
};
