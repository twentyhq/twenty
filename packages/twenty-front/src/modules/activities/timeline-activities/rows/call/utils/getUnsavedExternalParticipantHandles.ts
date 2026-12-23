import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type Call } from '@/activities/timeline-activities/rows/call/types/Call';
import { type CallParticipant } from '@/activities/timeline-activities/rows/call/types/CallParticipant';

const isExternalParticipant = ({
  direction,
  participant,
}: Pick<Call, 'direction'> & {
  participant: Pick<CallParticipant, 'role'>;
}): boolean =>
  (direction === 'INBOUND' && participant.role === 'FROM') ||
  (direction === 'OUTBOUND' && participant.role === 'TO');

export const getUnsavedExternalParticipantHandles = ({
  direction,
  callParticipants = [],
}: Pick<Call, 'direction' | 'callParticipants'>): string[] => {
  if (!isDefined(direction)) {
    return [];
  }

  const handles = callParticipants
    .filter(
      (participant) =>
        isExternalParticipant({ direction, participant }) &&
        !isDefined(participant.personId) &&
        !isDefined(participant.workspaceMemberId),
    )
    .map((participant) => participant.handle)
    .filter(isNonEmptyString);

  return [...new Set(handles)];
};
