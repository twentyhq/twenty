import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_RESULT_TO_CALL_STATUS } from 'src/constants/allo-result-to-call-status.constant';
import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import {
  type CallDirection,
  type CallStatus,
  type CallSyncFields,
} from 'src/logic-functions/types/call-sync-fields.type';

const MILLISECONDS_PER_MINUTE = 60_000;

const parseDate = (value: string | null): Date | null => {
  if (!isNonEmptyString(value)) {
    return null;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
};

const computeEndedAt = ({
  startedAt,
  lengthInMinutes,
}: {
  startedAt: Date | null;
  lengthInMinutes: number | null;
}): Date | null => {
  if (!isDefined(startedAt) || !isDefined(lengthInMinutes)) {
    return null;
  }

  return new Date(
    startedAt.getTime() + lengthInMinutes * MILLISECONDS_PER_MINUTE,
  );
};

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
}: {
  call: AlloCallCompletedEvent;
  applicationId: string;
}): CallSyncFields => {
  const direction = getCallDirection(call);
  const startedAt = parseDate(call.startDate);
  const endedAt = computeEndedAt({
    startedAt,
    lengthInMinutes: call.lengthInMinutes,
  });
  const externalParty =
    direction === 'OUTBOUND'
      ? { number: call.toNumber, name: call.toName }
      : { number: call.fromNumber, name: call.fromName };

  return {
    title: `Call with ${externalParty.name ?? externalParty.number ?? 'unknown number'}`,
    direction,
    status: getCallStatus(call),
    startedAt: startedAt?.toISOString() ?? null,
    answeredAt: null,
    endedAt: endedAt?.toISOString() ?? null,
    externalId: call.id,
    applicationId,
  };
};
