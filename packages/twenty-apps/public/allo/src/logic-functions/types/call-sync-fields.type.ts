export type CallDirection = 'INBOUND' | 'OUTBOUND';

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
  answeredAt: string | null;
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
