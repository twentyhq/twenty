import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';

import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';

const EMAIL_BLOCK_SETTINGS_COMMAND_MENU_ITEM_UNIVERSAL_IDENTIFIER =
  '5c8a2f41-97be-4f3d-9a46-2f18d17f30a2';

const EMAIL_PAGE_STYLE_COMMAND_MENU_ITEM_UNIVERSAL_IDENTIFIER =
  'c1c2d63f-7ec3-46aa-8a79-414cefb42705';

const getCommandMenuItemChanges = (
  commandMenuItem: Pick<
    FlatCommandMenuItem,
    'universalIdentifier' | 'label' | 'shortLabel' | 'isPinned'
  >,
): Partial<FlatCommandMenuItem> => {
  switch (commandMenuItem.universalIdentifier) {
    case EMAIL_BLOCK_SETTINGS_COMMAND_MENU_ITEM_UNIVERSAL_IDENTIFIER:
      return {
        ...(commandMenuItem.label === 'Add Block' && { label: 'Insert' }),
        ...(commandMenuItem.shortLabel === 'Add Block' && {
          shortLabel: 'Insert',
        }),
      };
    case EMAIL_PAGE_STYLE_COMMAND_MENU_ITEM_UNIVERSAL_IDENTIFIER:
      return {
        ...(!commandMenuItem.isPinned && { isPinned: true }),
        ...(commandMenuItem.shortLabel === 'Email Style' && {
          shortLabel: 'Style',
        }),
      };
    default:
      return {};
  }
};

export const buildCampaignEmailCommandMenuItemUpdates = ({
  commandMenuItems,
  now,
}: {
  commandMenuItems: FlatCommandMenuItem[];
  now: string;
}): FlatCommandMenuItem[] =>
  commandMenuItems
    .filter(
      (commandMenuItem) =>
        commandMenuItem.applicationUniversalIdentifier ===
        TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
    )
    .flatMap((commandMenuItem) => {
      const changes = getCommandMenuItemChanges(commandMenuItem);

      return Object.keys(changes).length === 0
        ? []
        : [{ ...commandMenuItem, ...changes, updatedAt: now }];
    });
