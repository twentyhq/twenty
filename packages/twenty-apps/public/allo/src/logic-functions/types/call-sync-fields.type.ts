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
  applicationId: string | null;
};
