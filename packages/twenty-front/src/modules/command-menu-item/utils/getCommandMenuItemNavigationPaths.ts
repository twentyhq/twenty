import { isDefined } from 'twenty-shared/utils';

import { isPathCommandMenuItemPayload } from '@/command-menu-item/engine-command/utils/isPathCommandMenuItemPayload';
import { type CommandMenuItemDefinition } from '@/command-menu-item/types/CommandMenuItemDefinition';

export const getCommandMenuItemNavigationPaths = (
  commandMenuItems: Pick<CommandMenuItemDefinition, 'payload'>[],
): string[] =>
  commandMenuItems
    .map(({ payload }) => payload)
    .filter(isDefined)
    .filter(isPathCommandMenuItemPayload)
    .map(({ path }) => path);
