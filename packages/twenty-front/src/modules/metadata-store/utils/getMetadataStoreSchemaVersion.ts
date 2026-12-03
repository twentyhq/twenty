import { METADATA_ENTITY_QUERY_DOCUMENTS } from '@/metadata-store/constants/MetadataEntityQueryDocuments';
import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { computeStringHash } from '@/metadata-store/utils/computeStringHash';
import { print } from 'graphql';
import { isDefined } from 'twenty-shared/utils';

const schemaVersionByMetadataEntityKey = new Map<MetadataEntityKey, string>();

export const getMetadataStoreSchemaVersion = (
  metadataEntityKey: MetadataEntityKey,
): string | undefined => {
  const documents = METADATA_ENTITY_QUERY_DOCUMENTS[metadataEntityKey];

  if (!isDefined(documents)) {
    return undefined;
  }

  const cachedSchemaVersion =
    schemaVersionByMetadataEntityKey.get(metadataEntityKey);

  if (isDefined(cachedSchemaVersion)) {
    return cachedSchemaVersion;
  }

  const schemaVersion = computeStringHash(documents.map(print).join('\n'));

  schemaVersionByMetadataEntityKey.set(metadataEntityKey, schemaVersion);

  return schemaVersion;
};
