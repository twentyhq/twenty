import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_RESULT_TO_CALL_STATUS } from 'src/constants/allo-result-to-call-status.constant';
import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import {
  type CallDirection,
  type CallStatus,
  type CallSyncFields,
} from 'src/logic-functions/types/call-sync-fields.type';
import { buildAlloCallTitleAndTimes } from 'src/logic-functions/utils/build-allo-call-title-and-times.util';

const getCallDirection = (
  call: Pick<AlloCallCompletedEvent, 'type'>,
): CallDirection => (call.type === 'OUTBOUND' ? 'OUTBOUND' : 'INBOUND');

const getCallStatus = (
  call: Pick<AlloCallCompletedEvent, 'result' | 'lengthInMinutes'>,
): CallStatus => {
  const mappedStatus = isNonEmptyString(call.result)
    ? ALLO_RESULT_TO_CALL_STATUS[call.result]
    : undefined;

  if (isDefined(mappedStatus)) {
    return mappedStatus;
  }

  // Allo may add results, so an unknown one falls back on whether the call lasted
  if (isDefined(call.lengthInMinutes) && call.lengthInMinutes > 0) {
    return 'ANSWERED';
  }

  return 'NO_ANSWER';
};

export const buildAlloCallSyncFields = ({
  call,
  applicationId,
  personName,
}: {
  call: AlloCallCompletedEvent;
  applicationId: string;
  personName: string | null;
}): CallSyncFields => {
  const { title, startedAt, endedAt } = buildAlloCallTitleAndTimes({
    call,
    personName,
  });

  return {
    title,
    direction: getCallDirection(call),
    status: getCallStatus(call),
    startedAt,
    endedAt,
    externalId: call.id,
    applicationId,
  };
};
