import { type STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'twenty-shared/metadata';

import { isStandardObject } from 'src/engine/metadata-modules/flat-object-metadata/utils/is-standard-object.util';
import { getWorkspaceContext } from 'src/engine/twenty-orm/storage/orm-workspace-context.storage';

export const isStandardObjectInWorkspaceContext = (
  nameSingular: keyof typeof STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
): boolean =>
  isStandardObject({
    flatObjectMetadataMaps: getWorkspaceContext().flatObjectMetadataMaps,
    nameSingular,
  });
