/* @license Enterprise */

import { type ShareableMetadataName } from 'src/engine/permissions/metadata-share/enums/shareable-metadata-name.enum';

export type UniversalIdentifiersSharedWithCallerByMetadataName = Partial<
  Record<ShareableMetadataName, ReadonlySet<string>>
>;
