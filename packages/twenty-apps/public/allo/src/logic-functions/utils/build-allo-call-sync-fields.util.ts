import { isNonEmptyString } from '@sniptt/guards';

import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import {
  type CallDirection,
  type CallStatus,
  type CallSyncFields,
} from 'src/logic-functions/types/call-sync-fields.type';

const ALLO_RESULT_TO_CALL_STATUS: Record<string, CallStatus> = {
  ANSWERED: 'ANSWERED',
  VOICEMAIL: 'VOICEMAIL',
  TRANSFERRED_AI: 'ANSWERED',
  TRANSFERRED_EXTERNAL: 'ANSWERED',
  RECEIVED: 'NO_ANSWER',
  CLOSED: 'NO_ANSWER',
  BLOCKED: 'FAILED',
  FAILED: 'FAILED',
  FAILED_EXTERNAL: 'FAILED',
};

const MILLISECONDS_PER_MINUTE = 60_000;

export const getAlloCallDirection = (
  call: Pick<AlloCallCompletedEvent, 'type'>,
): CallDirection => (call.type === 'OUTBOUND' ? 'OUTBOUND' : 'INBOUND');

// Allo may add results, so an unknown one falls back on whether the call lasted
const getAlloCallStatus = (
  call: Pick<AlloCallCompletedEvent, 'result' | 'lengthInMinutes'>,
): CallStatus =>
  (isNonEmptyString(call.result)
    ? ALLO_RESULT_TO_CALL_STATUS[call.result]
    : undefined) ??
  ((call.lengthInMinutes ?? 0) > 0 ? 'ANSWERED' : 'NO_ANSWER');

const parseDate = (value: string | null): Date | null => {
  if (!isNonEmptyString(value)) {
    return null;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
};

export const getAlloCallExternalParty = (
  call: AlloCallCompletedEvent,
): { number: string | null; name: string | null } =>
  getAlloCallDirection(call) === 'OUTBOUND'
    ? { number: call.toNumber, name: call.toName }
    : { number: call.fromNumber, name: call.fromName };

export const buildAlloCallSyncFields = ({
  call,
  applicationId,
}: {
  call: AlloCallCompletedEvent;
  applicationId: string | null;
}): CallSyncFields => {
  const startedAt = parseDate(call.startDate);
  const endedAt =
    startedAt !== null && call.lengthInMinutes !== null
      ? new Date(
          startedAt.getTime() + call.lengthInMinutes * MILLISECONDS_PER_MINUTE,
        )
      : null;
  const externalParty = getAlloCallExternalParty(call);

  return {
    title: `Call with ${externalParty.name ?? externalParty.number ?? 'unknown number'}`,
    direction: getAlloCallDirection(call),
    status: getAlloCallStatus(call),
    startedAt: startedAt?.toISOString() ?? null,
    answeredAt: null,
    endedAt: endedAt?.toISOString() ?? null,
    externalId: call.id,
    applicationId,
  };
};
