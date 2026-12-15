import { isBefore } from 'date-fns';
import { isDefined } from 'twenty-shared/utils';

import { type InboxThreadParticipantFieldsFragment } from '@/ai-chat/threads/types/InboxThreadParticipantFieldsFragment';

export const mergeAiChatThreadParticipants = (
  participants: Record<string, InboxThreadParticipantFieldsFragment>,
  incomingParticipants: InboxThreadParticipantFieldsFragment[],
): Record<string, InboxThreadParticipantFieldsFragment> =>
  incomingParticipants.reduce((mergedParticipants, incomingParticipant) => {
    const participant = mergedParticipants[incomingParticipant.threadId];

    return isDefined(participant?.updatedAt) &&
      isBefore(incomingParticipant.updatedAt, participant.updatedAt)
      ? mergedParticipants
      : {
          ...mergedParticipants,
          [incomingParticipant.threadId]: incomingParticipant,
        };
  }, participants);
