import { type AvatarGroupParticipant } from '@/activities/calendar/types/AvatarGroupParticipant';

export type CallParticipant = AvatarGroupParticipant & {
  id: string;
  role: 'FROM' | 'TO';
  personId: string | null;
  workspaceMemberId: string | null;
};
