import { type MessageDescriptor } from '@lingui/core';
import { type AllMetadataName } from 'twenty-shared/metadata';

import { type MetadataFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity.type';
import { type WorkspaceMigrationActionType } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

export type FlatEntityValidationError<TCode extends string = string> = {
  code: TCode;
  message: string;
  userFriendlyMessage?: MessageDescriptor;
  value?: unknown;
};

export type FailedFlatEntityValidation<
  TMetadataName extends AllMetadataName,
  TActionType extends WorkspaceMigrationActionType,
> = {
  // Part of the validation error returned by the API when an entity validator rejects the change
  status?: 'fail';
  type: TActionType;
  metadataName: TMetadataName;
  errors: FlatEntityValidationError[];
  flatEntityMinimalInformation: Partial<MetadataFlatEntity<TMetadataName>>;
};
