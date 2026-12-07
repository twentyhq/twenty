import {
  CUSTOM_OBJECT_PRIORITY_RANK,
  STANDARD_OBJECTS_BY_PRIORITY_RANK,
} from 'src/engine/core-modules/search/constants/standard-objects-by-priority-rank';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { belongsToTwentyStandardApp } from 'src/engine/metadata-modules/utils/belongs-to-twenty-standard-app.util';

export const getObjectPriorityRank = (
  flatObjectMetadata: FlatObjectMetadata,
): number =>
  belongsToTwentyStandardApp(flatObjectMetadata)
    ? (STANDARD_OBJECTS_BY_PRIORITY_RANK.get(flatObjectMetadata.nameSingular) ??
      0)
    : CUSTOM_OBJECT_PRIORITY_RANK;
