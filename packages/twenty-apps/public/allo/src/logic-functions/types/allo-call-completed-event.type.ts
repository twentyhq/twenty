import { type CallDirection } from 'src/logic-functions/types/call-sync-fields.type';

export type AlloTranscriptionEntry = {
  source: string | null;
  time: string | null;
  text: string;
};

export type AlloCallCompletedEvent = {
  id: string;
  startDate: string | null;
  type: CallDirection;
  result: string | null;
  fromNumber: string | null;
  fromName: string | null;
  toNumber: string | null;
  toName: string | null;
  lengthInMinutes: number | null;
  userEmail: string | null;
  hasRecording: boolean;
  recordingDownloadUrl: string | null;
  summary: string | null;
  transcriptions: AlloTranscriptionEntry[];
};
