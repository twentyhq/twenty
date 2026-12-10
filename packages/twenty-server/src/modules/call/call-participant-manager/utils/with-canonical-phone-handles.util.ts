import { isDefined } from 'twenty-shared/utils';

import { CALL_PARTICIPANT_PERSON_HANDLE_FIELD } from 'src/modules/call/call-participant-manager/constants/call-participant-person-handle-field.constant';
import { type CallParticipantWorkspaceEntity } from 'src/modules/call/standard-objects/call-participant.workspace-entity';
import { canonicalizePersonHandle } from 'src/modules/match-participant/person-handle-field/utils/canonicalize-person-handle.util';

// apps write handles through the record API in any format, so matching compares the canonical form in memory only
export const withCanonicalPhoneHandles = (
  participants: CallParticipantWorkspaceEntity[],
): CallParticipantWorkspaceEntity[] =>
  participants.flatMap((participant) => {
    const handle = canonicalizePersonHandle({
      type: CALL_PARTICIPANT_PERSON_HANDLE_FIELD.type,
      value: participant.handle,
    });

    return isDefined(handle) ? [{ ...participant, handle }] : [];
  });
