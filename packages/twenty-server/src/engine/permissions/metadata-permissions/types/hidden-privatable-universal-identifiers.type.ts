import { type PrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/types/privatable-metadata-name.type';

export type HiddenPrivatableUniversalIdentifiers = Record<
  PrivatableMetadataName,
  Set<string>
>;
