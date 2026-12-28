import { isAfter } from 'date-fns';
import { isDefined } from 'twenty-shared/utils';

import { type AgentChatThreadParticipantFieldsFragment } from '~/generated-metadata/graphql';

export const getNewerAiChatThreadParticipants = ({
  heldParticipantsByThreadId,
  participants,
}: {
  heldParticipantsByThreadId: Record<
    string,
    AgentChatThreadParticipantFieldsFragment
  >;
  participants: AgentChatThreadParticipantFieldsFragment[];
}) =>
  participants.filter((participant) => {
    const heldParticipant = heldParticipantsByThreadId[participant.threadId];

    return (
      !isDefined(heldParticipant?.updatedAt) ||
      isAfter(participant.updatedAt, heldParticipant.updatedAt)
    );
  });
