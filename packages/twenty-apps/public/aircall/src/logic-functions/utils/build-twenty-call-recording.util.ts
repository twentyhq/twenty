import { type TwentyCallRecording } from 'src/logic-functions/types/twenty-call-recording.type';
import { computeTwentyCallRecordingId } from 'src/logic-functions/utils/compute-twenty-call-recording-id.util';

export const buildTwentyCallRecording = ({
  aircallCallId,
  ...fields
}: { aircallCallId: string } & Pick<
  TwentyCallRecording,
  'callId' | 'applicationId' | 'title' | 'startedAt' | 'endedAt'
>): TwentyCallRecording => ({
  ...fields,
  id: computeTwentyCallRecordingId(aircallCallId),
  externalRecordingId: aircallCallId,
  status: 'COMPLETED',
});
