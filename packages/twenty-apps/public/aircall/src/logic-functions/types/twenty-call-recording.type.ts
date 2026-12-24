import { type TwentyCallFields } from 'src/logic-functions/types/twenty-call-fields.type';

export type TwentyCallRecording = Pick<
  TwentyCallFields,
  'title' | 'startedAt' | 'endedAt'
> & {
  id: string;
  callId: string;
  applicationId: string;
  externalRecordingId: string;
  status: 'COMPLETED';
};
