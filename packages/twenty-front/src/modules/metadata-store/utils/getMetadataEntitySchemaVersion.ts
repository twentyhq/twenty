import { METADATA_ENTITY_QUERY_DOCUMENTS } from '@/metadata-store/constants/MetadataEntityQueryDocuments';
import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { sha256 } from '@noble/hashes/sha2';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils';
import { print } from 'graphql';
import { isDefined } from 'twenty-shared/utils';

const schemaVersionByMetadataEntityKey = new Map<MetadataEntityKey, string>();

export const getMetadataEntitySchemaVersion = (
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

  const schemaVersion = bytesToHex(
    sha256(utf8ToBytes(documents.map(print).join('\n'))),
  );

  schemaVersionByMetadataEntityKey.set(metadataEntityKey, schemaVersion);

  return schemaVersion;
};
