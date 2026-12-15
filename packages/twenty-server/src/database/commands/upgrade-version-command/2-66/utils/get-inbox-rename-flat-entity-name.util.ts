import { type InboxRenameFlatEntity } from 'src/database/commands/upgrade-version-command/2-66/types/inbox-rename-flat-entity.type';
import { type InboxRenameMetadataName } from 'src/database/commands/upgrade-version-command/2-66/types/inbox-rename-metadata-name.type';

export const getInboxRenameFlatEntityName = (
  flatEntity: InboxRenameFlatEntity<InboxRenameMetadataName>,
): string => {
  if ('nameSingular' in flatEntity) {
    return flatEntity.nameSingular;
  }

  if ('name' in flatEntity) {
    return flatEntity.name;
  }

  return flatEntity.label;
};
