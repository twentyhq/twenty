import { type CALL_DIRECTIONS } from 'src/constants/call-directions.constant';

export type CallDirection = (typeof CALL_DIRECTIONS)[number];

export type CallStatus =
  | 'RINGING'
  | 'IN_PROGRESS'
  | 'ANSWERED'
  | 'NO_ANSWER'
  | 'BUSY'
  | 'VOICEMAIL'
  | 'FAILED';

export type CallSyncFields = {
  title: string;
  direction: CallDirection;
  status: CallStatus;
  startedAt: string | null;
  answeredAt?: string;
  endedAt: string | null;
  externalId: string;
  applicationId: string;
};

export type CallParticipantRecord = {
  id: string;
  callId: string;
  role: 'FROM' | 'TO';
  handle: string | null;
  displayName: string | null;
  personId: string | null;
  workspaceMemberId: string | null;
};

export type CallTargetRecord = {
  id: string;
  callId: string;
  targetPersonId: string | null;
  targetCompanyId: string | null;
  targetOpportunityId: string | null;
  isAutomaticallyAssigned: true;
  isManuallyAssigned: false;
};

export type CallRecordingAudioFile = { fileId: string; label: string };

export type CallRecordingTranscriptEntry = {
  participant: { name: string | null };
  words: { text: string; start_timestamp?: { relative: number } }[];
};

export type CallRecordingSyncFields = Partial<
  Pick<CallSyncFields, 'title' | 'startedAt' | 'endedAt'> & {
    status: 'COMPLETED';
    externalRecordingId: string;
    callId: string;
    transcript: CallRecordingTranscriptEntry[];
    summary: { blocknote: null; markdown: string };
    audio: CallRecordingAudioFile[];
  }
>;
