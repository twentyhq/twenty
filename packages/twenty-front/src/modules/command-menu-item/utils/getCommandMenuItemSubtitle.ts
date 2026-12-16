import { type CommandMenuItemDefinition } from '@/command-menu-item/types/CommandMenuItemDefinition';
import { isSettingsSubPageNavigationCommandMenuItem } from '@/command-menu-item/utils/isSettingsSubPageNavigationCommandMenuItem';
import { t } from '@lingui/core/macro';

export const getCommandMenuItemSubtitle = (
  item: Pick<CommandMenuItemDefinition, 'engineComponentKey' | 'payload'>,
): string | undefined =>
  isSettingsSubPageNavigationCommandMenuItem(item) ? t`Settings` : undefined;
