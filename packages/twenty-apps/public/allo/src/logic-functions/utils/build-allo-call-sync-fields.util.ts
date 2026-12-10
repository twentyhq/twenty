import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import { type CallSyncFields } from 'src/logic-functions/types/call-sync-fields.type';
import { getAlloCallDirection } from 'src/logic-functions/utils/get-allo-call-direction.util';
import { getAlloCallExternalParty } from 'src/logic-functions/utils/get-allo-call-external-party.util';
import { getAlloCallStatus } from 'src/logic-functions/utils/get-allo-call-status.util';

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

export const buildAlloCallSyncFields = ({
  call,
  applicationId,
}: {
  call: Pick<
    AlloCallCompletedEvent,
    | 'id'
    | 'type'
    | 'result'
    | 'startDate'
    | 'lengthInMinutes'
    | 'fromNumber'
    | 'fromName'
    | 'toNumber'
    | 'toName'
  >;
  applicationId: string;
}): CallSyncFields => {
  const startedAt = parseDate(call.startDate);
  const endedAt = computeEndedAt({
    startedAt,
    lengthInMinutes: call.lengthInMinutes,
  });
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
