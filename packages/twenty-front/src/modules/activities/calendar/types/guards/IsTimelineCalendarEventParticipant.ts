import { type AvatarGroupParticipant } from '@/activities/calendar/types/AvatarGroupParticipant';
import { type TimelineCalendarEventParticipant } from '~/generated/graphql';

export const isTimelineCalendarEventParticipant = (
  participant: AvatarGroupParticipant | TimelineCalendarEventParticipant,
): participant is TimelineCalendarEventParticipant => {
  return 'avatarUrl' in participant;
};
