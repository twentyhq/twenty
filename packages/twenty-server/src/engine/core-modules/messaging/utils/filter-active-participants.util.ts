import { MessageParticipantRole } from 'twenty-shared/types';

import { type TimelineThreadParticipant } from 'src/engine/core-modules/messaging/types/timeline-thread-participant.type';

export const filterActiveParticipants = (
  participants: TimelineThreadParticipant[],
): TimelineThreadParticipant[] => {
  return participants.filter(
    (participant) => participant.role === MessageParticipantRole.FROM,
  );
};
