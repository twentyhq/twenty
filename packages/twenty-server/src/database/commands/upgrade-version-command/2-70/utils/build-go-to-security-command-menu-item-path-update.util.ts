import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';

export const GO_TO_SECURITY_COMMAND_MENU_ITEM_UNIVERSAL_IDENTIFIER =
  '358e69b2-0789-44e2-add7-bdef68413be8';

export const LEGACY_GO_TO_SECURITY_PATH = '/settings/security';

export const GO_TO_SECURITY_PATH = '/settings/general#security';

export const buildGoToSecurityCommandMenuItemPathUpdate = ({
  existingCommandMenuItem,
  now,
}: {
  existingCommandMenuItem: FlatCommandMenuItem | undefined;
  now: string;
}): FlatCommandMenuItem | undefined => {
  if (
    !isDefined(existingCommandMenuItem) ||
    existingCommandMenuItem.applicationUniversalIdentifier !==
      TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER ||
    !isDefined(existingCommandMenuItem.payload) ||
    !('path' in existingCommandMenuItem.payload) ||
    existingCommandMenuItem.payload.path !== LEGACY_GO_TO_SECURITY_PATH
  ) {
    return undefined;
  }

  return {
    ...existingCommandMenuItem,
    payload: { path: GO_TO_SECURITY_PATH },
    updatedAt: now,
  };
};
