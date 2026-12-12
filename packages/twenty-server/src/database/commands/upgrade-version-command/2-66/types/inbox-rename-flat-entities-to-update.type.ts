import { type InboxRenameFlatEntity } from 'src/database/commands/upgrade-version-command/2-66/types/inbox-rename-flat-entity.type';
import { type InboxRenameMetadataName } from 'src/database/commands/upgrade-version-command/2-66/types/inbox-rename-metadata-name.type';

export type InboxRenameFlatEntitiesToUpdate = {
  [TMetadataName in InboxRenameMetadataName]: InboxRenameFlatEntity<TMetadataName>[];
};
