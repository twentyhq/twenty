import { type InboxRenameFlatEntitiesToUpdate } from 'src/database/commands/upgrade-version-command/2-66/types/inbox-rename-flat-entities-to-update.type';

export const EMPTY_INBOX_RENAME_FLAT_ENTITIES_TO_UPDATE: InboxRenameFlatEntitiesToUpdate =
  {
    objectMetadata: [],
    fieldMetadata: [],
    commandMenuItem: [],
  };
