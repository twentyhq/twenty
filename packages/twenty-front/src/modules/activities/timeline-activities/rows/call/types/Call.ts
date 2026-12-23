import { type CallParticipant } from '@/activities/timeline-activities/rows/call/types/CallParticipant';

export type Call = {
  id: string;
  title: string | null;
  direction: string | null;
  status: string | null;
  startedAt: string | null;
  answeredAt: string | null;
  endedAt: string | null;
  callParticipants?: CallParticipant[];
  __typename: 'Call';
};
