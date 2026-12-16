import { type InboxRenameMetadataName } from 'src/database/commands/upgrade-version-command/2-66/types/inbox-rename-metadata-name.type';
import { type AllFlatEntityOperationByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-to-create-delete-update.type';

export type InboxRenameFlatEntity<
  TMetadataName extends InboxRenameMetadataName,
> = NonNullable<
  AllFlatEntityOperationByMetadataName[TMetadataName]
>['flatEntityToUpdate'][number];
