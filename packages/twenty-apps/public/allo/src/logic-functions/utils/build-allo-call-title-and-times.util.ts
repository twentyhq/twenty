import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import { type CallSyncFields } from 'src/logic-functions/types/call-sync-fields.type';
import { getAlloCallExternalParty } from 'src/logic-functions/utils/get-allo-call-external-party.util';

const MILLISECONDS_PER_MINUTE = 60_000;

const parseDate = (value: string | null): Date | null => {
  if (!isNonEmptyString(value)) {
    return null;
  }

  return new Date(value);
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

export const buildAlloCallTitleAndTimes = ({
  call,
  personName,
}: {
  call: AlloCallCompletedEvent;
  personName: string | null;
}): Pick<CallSyncFields, 'title' | 'startedAt' | 'endedAt'> => {
  const startedAt = parseDate(call.startDate);
  const endedAt = computeEndedAt({
    startedAt,
    lengthInMinutes: call.lengthInMinutes,
  });
  const externalParty = getAlloCallExternalParty(call);

  return {
    title: `Call with ${personName ?? externalParty.name ?? externalParty.number ?? 'unknown number'}`,
    startedAt: startedAt?.toISOString() ?? null,
    endedAt: endedAt?.toISOString() ?? null,
  };
};
