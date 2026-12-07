import {
  CUSTOM_OBJECT_SEARCH_WEIGHT,
  DEFAULT_STANDARD_OBJECT_SEARCH_WEIGHT,
  STANDARD_OBJECT_SEARCH_WEIGHTS,
} from 'src/engine/core-modules/search/constants/search-object-weights.constant';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { belongsToTwentyStandardApp } from 'src/engine/metadata-modules/utils/belongs-to-twenty-standard-app.util';

export const getObjectSearchWeight = (
  flatObjectMetadata: FlatObjectMetadata,
): number =>
  belongsToTwentyStandardApp(flatObjectMetadata)
    ? (STANDARD_OBJECT_SEARCH_WEIGHTS.get(flatObjectMetadata.nameSingular) ??
      DEFAULT_STANDARD_OBJECT_SEARCH_WEIGHT)
    : CUSTOM_OBJECT_SEARCH_WEIGHT;
