import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';

import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';

const DOMAINS_COMMAND_MENU_ITEM_UNIVERSAL_IDENTIFIER =
  '2d071684-fb5e-4222-b560-4c7ab2597fb4';

const FORMER_DOMAINS_PATH = '/settings/domains';

const DOMAINS_PATH = '/settings/general/subdomain';

export const buildDomainsCommandMenuItemPathUpdates = ({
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
          DOMAINS_COMMAND_MENU_ITEM_UNIVERSAL_IDENTIFIER &&
        commandMenuItem.payload?.path === FORMER_DOMAINS_PATH,
    )
    .map((commandMenuItem) => ({
      ...commandMenuItem,
      payload: { ...commandMenuItem.payload, path: DOMAINS_PATH },
      updatedAt: now,
    }));
