import { type PrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/types/privatable-metadata-name.type';

export type ItemPermissionFlagPrefix<
  TMetadataName extends PrivatableMetadataName,
> = TMetadataName extends 'pageLayout' ? 'page' : TMetadataName;
