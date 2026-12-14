import {
  CUSTOM_OBJECT_SEARCH_RANK,
  OTHER_STANDARD_OBJECT_SEARCH_RANK,
  STANDARD_OBJECTS_SEARCH_RANK,
} from 'src/engine/core-modules/search/constants/standard-objects-search-rank.constant';
import { type SearchObjectRank } from 'src/engine/core-modules/search/types/search-object-rank.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { belongsToTwentyStandardApp } from 'src/engine/metadata-modules/utils/belongs-to-twenty-standard-app.util';

export const getSearchObjectRank = (
  flatObjectMetadata: FlatObjectMetadata,
): SearchObjectRank =>
  belongsToTwentyStandardApp(flatObjectMetadata)
    ? (STANDARD_OBJECTS_SEARCH_RANK.get(flatObjectMetadata.nameSingular) ??
      OTHER_STANDARD_OBJECT_SEARCH_RANK)
    : CUSTOM_OBJECT_SEARCH_RANK;
