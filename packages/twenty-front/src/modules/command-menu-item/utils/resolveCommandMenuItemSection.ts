import { isDefined } from 'twenty-shared/utils';

import { COMMAND_MENU_ITEM_SECTION_BY_AVAILABILITY_TYPE } from '@/command-menu-item/constants/CommandMenuItemSectionByAvailabilityType';
import { COMMAND_MENU_ITEM_SECTION_BY_ENGINE_COMPONENT_KEY } from '@/command-menu-item/constants/CommandMenuItemSectionByEngineComponentKey';
import { type CommandMenuItemDefinition } from '@/command-menu-item/types/CommandMenuItemDefinition';
import { type CommandMenuItemSection } from '@/command-menu-item/types/CommandMenuItemSection';
import { isSettingsSubPageNavigationCommandMenuItem } from '@/command-menu-item/utils/isSettingsSubPageNavigationCommandMenuItem';
import { type EngineComponentKey } from '~/generated-metadata/graphql';

const sectionByEngineComponentKey: Partial<
  Record<EngineComponentKey, CommandMenuItemSection>
> = COMMAND_MENU_ITEM_SECTION_BY_ENGINE_COMPONENT_KEY;

const isPerObjectCreationCommandMenuItem = (
  commandMenuItem: Pick<
    CommandMenuItemDefinition,
    'creationTargetObjectMetadataId'
  >,
): boolean => isDefined(commandMenuItem.creationTargetObjectMetadataId);

export const resolveCommandMenuItemSection = (
  commandMenuItem: Pick<
    CommandMenuItemDefinition,
    'engineComponentKey' | 'availabilityType' | 'creationTargetObjectMetadataId'
  > &
    Partial<Pick<CommandMenuItemDefinition, 'payload'>>,
): CommandMenuItemSection => {
  if (isPerObjectCreationCommandMenuItem(commandMenuItem)) {
    return 'CREATE_RECORD';
  }

  if (isSettingsSubPageNavigationCommandMenuItem(commandMenuItem)) {
    return 'SETTINGS';
  }

  return (
    sectionByEngineComponentKey[commandMenuItem.engineComponentKey] ??
    COMMAND_MENU_ITEM_SECTION_BY_AVAILABILITY_TYPE[
      commandMenuItem.availabilityType
    ]
  );
};
