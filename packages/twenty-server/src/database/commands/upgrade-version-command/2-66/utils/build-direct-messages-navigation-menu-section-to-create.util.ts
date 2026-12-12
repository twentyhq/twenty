import { isDefined } from 'twenty-shared/utils';

import { type FlatNavigationMenuItem } from 'src/engine/metadata-modules/flat-navigation-menu-item/types/flat-navigation-menu-item.type';
import { STANDARD_NAVIGATION_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-navigation-menu-item.constant';
import { createStandardNavigationMenuItemSectionFlatMetadata } from 'src/engine/workspace-manager/twenty-standard-application/utils/navigation-menu-item/create-standard-navigation-menu-item-section-flat-metadata.util';

type ExistingNavigationMenuItem = Pick<
  FlatNavigationMenuItem,
  | 'id'
  | 'universalIdentifier'
  | 'userWorkspaceId'
  | 'parentId'
  | 'builtInSectionKey'
  | 'position'
>;

export const buildDirectMessagesNavigationMenuSectionToCreate = ({
  navigationMenuItems,
  generateId,
  twentyStandardApplicationId,
  workspaceId,
  now,
}: {
  navigationMenuItems: ExistingNavigationMenuItem[];
  generateId: () => string;
  twentyStandardApplicationId: string;
  workspaceId: string;
  now: string;
}): FlatNavigationMenuItem | null => {
  const directMessagesSectionDefinition =
    STANDARD_NAVIGATION_MENU_ITEMS.chatsTabDirectMessages;
  const workspaceItems = navigationMenuItems.filter(
    (item) => !isDefined(item.userWorkspaceId),
  );

  const isAlreadyThere = workspaceItems.some(
    (item) =>
      item.universalIdentifier ===
        directMessagesSectionDefinition.universalIdentifier ||
      item.builtInSectionKey ===
        directMessagesSectionDefinition.builtInSectionKey,
  );

  const channelsSection = workspaceItems.find(
    (item) => item.builtInSectionKey === 'aiChatChannels',
  );

  if (isAlreadyThere || !isDefined(channelsSection)) {
    return null;
  }

  const parent = workspaceItems.find(
    (item) => item.id === channelsSection.parentId,
  );
  const nextSiblingPositions = workspaceItems
    .filter(
      (item) =>
        item.parentId === channelsSection.parentId &&
        item.position > channelsSection.position,
    )
    .map((item) => item.position);
  const position =
    nextSiblingPositions.length > 0
      ? (channelsSection.position + Math.min(...nextSiblingPositions)) / 2
      : channelsSection.position + 1;

  return createStandardNavigationMenuItemSectionFlatMetadata({
    universalIdentifier: directMessagesSectionDefinition.universalIdentifier,
    name: null,
    builtInSectionKey: directMessagesSectionDefinition.builtInSectionKey,
    position,
    parent,
    navigationMenuItemId: generateId(),
    workspaceId,
    twentyStandardApplicationId,
    now,
  });
};
