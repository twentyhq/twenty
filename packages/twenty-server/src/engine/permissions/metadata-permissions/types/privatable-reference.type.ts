import { type PrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/types/privatable-metadata-name.type';

export type PrivatableReference = {
  metadataName: PrivatableMetadataName;
  getUniversalIdentifier: (
    flatEntity: Record<string, unknown>,
  ) => string | undefined;
};
