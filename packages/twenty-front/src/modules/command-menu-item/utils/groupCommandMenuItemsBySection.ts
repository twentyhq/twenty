import { type CommandMenuItemDefinition } from '@/command-menu-item/types/CommandMenuItemDefinition';
import { type CommandMenuItemSection } from '@/command-menu-item/types/CommandMenuItemSection';
import { resolveCommandMenuItemSection } from '@/command-menu-item/utils/resolveCommandMenuItemSection';

export const groupCommandMenuItemsBySection = <
  TCommandMenuItem extends Pick<
    CommandMenuItemDefinition,
    'engineComponentKey' | 'availabilityType' | 'creationTargetObjectMetadataId'
  > &
    Partial<Pick<CommandMenuItemDefinition, 'payload'>>,
>({
  commandMenuItems,
  isInboxEnabled,
}: {
  commandMenuItems: TCommandMenuItem[];
  isInboxEnabled: boolean;
}): Record<CommandMenuItemSection, TCommandMenuItem[]> => {
  const commandMenuItemsBySection: Record<
    CommandMenuItemSection,
    TCommandMenuItem[]
  > = {
    SELECTION: [],
    CURRENT_VIEW: [],
    THIS_OBJECT: [],
    WORKSPACE: [],
    GO_TO: [],
    SETTINGS: [],
    CREATE_RECORD: [],
    DEVELOPER: [],
    INBOX: [],
    ASK_AI: [],
    SEARCH: [],
    FALLBACK: [],
  };

  for (const commandMenuItem of commandMenuItems) {
    const section = resolveCommandMenuItemSection(commandMenuItem);
    const displaySection =
      section === 'INBOX' && !isInboxEnabled ? 'ASK_AI' : section;

    commandMenuItemsBySection[displaySection].push(commandMenuItem);
  }

  return commandMenuItemsBySection;
};
