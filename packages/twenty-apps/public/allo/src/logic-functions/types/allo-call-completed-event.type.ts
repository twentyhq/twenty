export type AlloTranscriptionEntry = {
  source: string | null;
  time: string | null;
  text: string;
};

export type AlloCallCompletedEvent = {
  id: string;
  startDate: string | null;
  type: string | null;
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
