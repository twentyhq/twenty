import { type RecordEventToMatch } from 'src/engine/core-modules/trigger/types/record-event-to-match.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { parseEventNameOrThrow } from 'src/engine/workspace-event-emitter/utils/parse-event-name';

// The batch carries the object as it was when the event was emitted, so a later rename changes nothing
export const getRecordEventToMatch = ({
  name,
  objectMetadata,
}: {
  name: string;
  objectMetadata: Pick<FlatObjectMetadata, 'id'>;
}): RecordEventToMatch => ({
  objectMetadataId: objectMetadata.id,
  action: parseEventNameOrThrow(name).action,
});
