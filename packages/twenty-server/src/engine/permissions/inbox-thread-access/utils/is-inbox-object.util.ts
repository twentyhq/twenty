import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { INBOX_OBJECT_UNIVERSAL_IDENTIFIERS } from 'src/engine/permissions/inbox-thread-access/constants/inbox-object-universal-identifiers.constant';

export const isInboxObject = ({
  universalIdentifier,
}: Pick<FlatObjectMetadata, 'universalIdentifier'>): boolean =>
  INBOX_OBJECT_UNIVERSAL_IDENTIFIERS.includes(universalIdentifier);
