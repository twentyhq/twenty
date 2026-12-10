import { isString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { CALL_PARTICIPANT_PERSON_HANDLE_FIELD } from 'src/modules/call/call-participant-manager/constants/call-participant-person-handle-field.constant';
import { canonicalizePersonHandle } from 'src/modules/match-participant/person-handle-field/utils/canonicalize-person-handle.util';

// stored canonical so a person change finds participants by exact handle, as message ingestion does
export const applyCanonicalCallParticipantHandle = <
  TRecord extends { handle?: unknown; [key: string]: unknown },
>(
  record: TRecord,
): TRecord => {
  const handle = canonicalizePersonHandle({
    type: CALL_PARTICIPANT_PERSON_HANDLE_FIELD.type,
    value: isString(record.handle) ? record.handle : null,
  });

  return isDefined(handle) ? { ...record, handle } : record;
};
