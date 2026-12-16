import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';

import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { STANDARD_COMMAND_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-command-menu-item.constant';

const getCommandMenuItemChanges = (
  commandMenuItem: Pick<
    FlatCommandMenuItem,
    'universalIdentifier' | 'label' | 'shortLabel' | 'isPinned'
  >,
): Partial<FlatCommandMenuItem> => {
  switch (commandMenuItem.universalIdentifier) {
    case STANDARD_COMMAND_MENU_ITEMS.emailBlockSettings.universalIdentifier:
      return {
        ...(commandMenuItem.label === 'Add Block' && { label: 'Insert' }),
        ...(commandMenuItem.shortLabel === 'Add Block' && {
          shortLabel: 'Insert',
        }),
      };
    case STANDARD_COMMAND_MENU_ITEMS.emailPageStyle.universalIdentifier:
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
