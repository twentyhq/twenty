export type CallDirection = 'INBOUND' | 'OUTBOUND';

export type CallStatus =
  | 'RINGING'
  | 'IN_PROGRESS'
  | 'ANSWERED'
  | 'NO_ANSWER'
  | 'BUSY'
  | 'VOICEMAIL'
  | 'FAILED';

export type Call = {
  id: string;
  title: string | null;
  direction: CallDirection;
  status: CallStatus;
  startedAt: string | null;
  answeredAt: string | null;
  endedAt: string | null;
  __typename: 'Call';
};
