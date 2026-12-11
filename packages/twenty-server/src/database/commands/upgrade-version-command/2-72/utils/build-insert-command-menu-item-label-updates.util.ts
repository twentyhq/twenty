import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';

import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';

const EMAIL_BLOCK_SETTINGS_COMMAND_MENU_ITEM_UNIVERSAL_IDENTIFIER =
  '5c8a2f41-97be-4f3d-9a46-2f18d17f30a2';

const FORMER_LABEL = 'Add Block';

const LABEL = 'Insert';

export const buildInsertCommandMenuItemLabelUpdates = ({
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
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER &&
        commandMenuItem.universalIdentifier ===
          EMAIL_BLOCK_SETTINGS_COMMAND_MENU_ITEM_UNIVERSAL_IDENTIFIER &&
        (commandMenuItem.label === FORMER_LABEL ||
          commandMenuItem.shortLabel === FORMER_LABEL),
    )
    .map((commandMenuItem) => ({
      ...commandMenuItem,
      label:
        commandMenuItem.label === FORMER_LABEL ? LABEL : commandMenuItem.label,
      shortLabel:
        commandMenuItem.shortLabel === FORMER_LABEL
          ? LABEL
          : commandMenuItem.shortLabel,
      updatedAt: now,
    }));
