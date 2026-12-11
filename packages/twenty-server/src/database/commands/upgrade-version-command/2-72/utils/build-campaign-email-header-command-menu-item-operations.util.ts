import { isDefined } from 'twenty-shared/utils';

import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { STANDARD_COMMAND_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-command-menu-item.constant';

const UNIVERSAL_IDENTIFIERS_TO_CREATE = [
  STANDARD_COMMAND_MENU_ITEMS.emailPreview.universalIdentifier,
  STANDARD_COMMAND_MENU_ITEMS.emailHtml.universalIdentifier,
];

const EMAIL_PAGE_STYLE_UNIVERSAL_IDENTIFIER =
  STANDARD_COMMAND_MENU_ITEMS.emailPageStyle.universalIdentifier;

type CommandMenuItemsByUniversalIdentifier = Partial<
  Record<string, FlatCommandMenuItem>
>;

export const buildCampaignEmailHeaderCommandMenuItemOperations = ({
  existingByUniversalIdentifier,
  standardByUniversalIdentifier,
  now,
}: {
  existingByUniversalIdentifier: CommandMenuItemsByUniversalIdentifier;
  standardByUniversalIdentifier: CommandMenuItemsByUniversalIdentifier;
  now: string;
}): {
  commandMenuItemsToCreate: FlatCommandMenuItem[];
  commandMenuItemsToUpdate: FlatCommandMenuItem[];
} => {
  const commandMenuItemsToCreate = UNIVERSAL_IDENTIFIERS_TO_CREATE.filter(
    (universalIdentifier) =>
      !isDefined(existingByUniversalIdentifier[universalIdentifier]),
  )
    .map(
      (universalIdentifier) =>
        standardByUniversalIdentifier[universalIdentifier],
    )
    .filter(isDefined);

  const emailPageStyle =
    existingByUniversalIdentifier[EMAIL_PAGE_STYLE_UNIVERSAL_IDENTIFIER];
  const standardEmailPageStyle =
    standardByUniversalIdentifier[EMAIL_PAGE_STYLE_UNIVERSAL_IDENTIFIER];

  const isEmailPageStyleUpToDate =
    !isDefined(emailPageStyle) ||
    !isDefined(standardEmailPageStyle) ||
    (emailPageStyle.isPinned === standardEmailPageStyle.isPinned &&
      emailPageStyle.shortLabel === standardEmailPageStyle.shortLabel);

  if (isEmailPageStyleUpToDate) {
    return { commandMenuItemsToCreate, commandMenuItemsToUpdate: [] };
  }

  return {
    commandMenuItemsToCreate,
    commandMenuItemsToUpdate: [
      {
        ...emailPageStyle,
        isPinned: standardEmailPageStyle.isPinned,
        shortLabel: standardEmailPageStyle.shortLabel,
        updatedAt: now,
      },
    ],
  };
};
