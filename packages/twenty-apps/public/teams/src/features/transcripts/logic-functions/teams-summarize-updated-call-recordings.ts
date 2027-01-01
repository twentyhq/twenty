import {
  defineLogicFunction,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';
import {
  type DatabaseEventBatchPayload,
  type ObjectRecordUpdateEvent,
} from 'twenty-sdk/logic-function';

import { TEAMS_SUMMARIZE_UPDATED_CALL_RECORDINGS_UNIVERSAL_IDENTIFIER } from 'src/features/transcripts/constants/universal-identifiers';
import { type TeamsCallRecordingEventRecord } from 'src/features/transcripts/logic-functions/types/teams-call-recording-event-record.type';
import { enqueueTeamsTranscriptSummariesOrThrow } from 'src/features/transcripts/logic-functions/utils/enqueue-teams-transcript-summaries-or-throw';

export const teamsSummarizeUpdatedCallRecordingsHandler = (
  batch: DatabaseEventBatchPayload<
    ObjectRecordUpdateEvent<TeamsCallRecordingEventRecord>
  >,
) => enqueueTeamsTranscriptSummariesOrThrow(batch.events);

const CALL_RECORDING = STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.callRecording;

export default defineLogicFunction({
  universalIdentifier:
    TEAMS_SUMMARIZE_UPDATED_CALL_RECORDINGS_UNIVERSAL_IDENTIFIER,
  name: 'teams-summarize-updated-call-recordings',
  description:
    'Queues an AI summary for each Microsoft Teams Call Recording whose transcript changed.',
  handler: teamsSummarizeUpdatedCallRecordingsHandler,
  eventTriggerSettings: {
    on: 'recordEvent',
    objectUniversalIdentifier: CALL_RECORDING.universalIdentifier,
    action: 'updated',
    watchedFieldUniversalIdentifiers: [
      CALL_RECORDING.fields.transcript.universalIdentifier,
    ],
    batchMode: true,
  },
});
