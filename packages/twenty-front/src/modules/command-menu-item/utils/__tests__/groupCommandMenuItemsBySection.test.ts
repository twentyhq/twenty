import { groupCommandMenuItemsBySection } from '@/command-menu-item/utils/groupCommandMenuItemsBySection';
import {
  CommandMenuItemAvailabilityType,
  EngineComponentKey,
} from '~/generated-metadata/graphql';

const buildCommandMenuItem = (
  id: string,
  engineComponentKey: EngineComponentKey,
  availabilityType: CommandMenuItemAvailabilityType,
) => ({
  id,
  engineComponentKey,
  availabilityType,
});

describe('groupCommandMenuItemsBySection', () => {
  it('groups every section, empty ones included', () => {
    const sections = groupCommandMenuItemsBySection({
      commandMenuItems: [],
      isInboxEnabled: false,
    });

    expect(Object.keys(sections)).toEqual([
      'SELECTION',
      'CURRENT_VIEW',
      'THIS_OBJECT',
      'WORKSPACE',
      'GO_TO',
      'SETTINGS',
      'CREATE_RECORD',
      'DEVELOPER',
      'INBOX',
      'ASK_AI',
      'SEARCH',
      'FALLBACK',
    ]);
  });

  it('separates chat commands from Ask AI only when Inbox is enabled', () => {
    const commandMenuItems = [
      EngineComponentKey.NEW_AI_CHAT,
      EngineComponentKey.ASK_AI,
      EngineComponentKey.VIEW_PREVIOUS_AI_CHATS,
    ].map((engineComponentKey) => ({
      engineComponentKey,
      availabilityType: CommandMenuItemAvailabilityType.GLOBAL,
    }));
    const [newChat, askAi, openChat] = commandMenuItems;

    const enabled = groupCommandMenuItemsBySection({
      commandMenuItems,
      isInboxEnabled: true,
    });
    const disabled = groupCommandMenuItemsBySection({
      commandMenuItems,
      isInboxEnabled: false,
    });

    expect(enabled.INBOX).toEqual([newChat, openChat]);
    expect(enabled.ASK_AI).toEqual([askAi]);
    expect(disabled.INBOX).toEqual([]);
    expect(disabled.ASK_AI).toEqual(commandMenuItems);
  });

  it('keeps the incoming order within a section', () => {
    const commandMenuItems = [
      buildCommandMenuItem(
        'import',
        EngineComponentKey.IMPORT_RECORDS,
        CommandMenuItemAvailabilityType.GLOBAL_OBJECT_CONTEXT,
      ),
      buildCommandMenuItem(
        'search',
        EngineComponentKey.SEARCH_RECORDS,
        CommandMenuItemAvailabilityType.GLOBAL,
      ),
      buildCommandMenuItem(
        'export-view',
        EngineComponentKey.EXPORT_VIEW,
        CommandMenuItemAvailabilityType.GLOBAL_OBJECT_CONTEXT,
      ),
      buildCommandMenuItem(
        'create-view',
        EngineComponentKey.CREATE_NEW_VIEW,
        CommandMenuItemAvailabilityType.GLOBAL_OBJECT_CONTEXT,
      ),
    ];
    const commandMenuItemsBySection = groupCommandMenuItemsBySection({
      commandMenuItems,
      isInboxEnabled: false,
    });

    expect(
      commandMenuItemsBySection.THIS_OBJECT.map((item) => item.id),
    ).toEqual(['import', 'create-view']);
    expect(
      commandMenuItemsBySection.CURRENT_VIEW.map((item) => item.id),
    ).toEqual(['export-view']);
    expect(commandMenuItemsBySection.SEARCH.map((item) => item.id)).toEqual([
      'search',
    ]);
  });
});
