/* @license Enterprise */

import { type PrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/types/privatable-metadata-name.type';

export type UniversalIdentifiersSharedWithCallerByMetadataName = Partial<
  Record<PrivatableMetadataName, ReadonlySet<string>>
>;
