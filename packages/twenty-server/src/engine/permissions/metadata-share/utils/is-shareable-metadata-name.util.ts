/* @license Enterprise */

import { ShareableMetadataName } from 'src/engine/permissions/metadata-share/enums/shareable-metadata-name.enum';

export const isShareableMetadataName = (
  metadataName: string,
): metadataName is ShareableMetadataName =>
  Object.values<string>(ShareableMetadataName).includes(metadataName);
