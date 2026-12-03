import { METADATA_ENTITY_QUERY_DOCUMENTS } from '@/metadata-store/constants/MetadataEntityQueryDocuments';
import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { computeStringHash } from '@/metadata-store/utils/computeStringHash';
import { print } from 'graphql';
import { isDefined } from 'twenty-shared/utils';

const cacheShapeByMetadataEntityKey = new Map<MetadataEntityKey, string>();

export const getMetadataEntityCacheShape = (
  metadataEntityKey: MetadataEntityKey,
): string | undefined => {
  const documents = METADATA_ENTITY_QUERY_DOCUMENTS[metadataEntityKey];

  if (!isDefined(documents)) {
    return undefined;
  }

  const cachedCacheShape = cacheShapeByMetadataEntityKey.get(metadataEntityKey);

  if (isDefined(cachedCacheShape)) {
    return cachedCacheShape;
  }

  const cacheShape = computeStringHash(documents.map(print).join('\n'));

  cacheShapeByMetadataEntityKey.set(metadataEntityKey, cacheShape);

  return cacheShape;
};
