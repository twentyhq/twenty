import { isNonEmptyArray } from '@sniptt/guards';
import {
  type DatabaseEventBatchPayload,
  enqueueJobs,
  type ObjectRecordCreateEvent,
  type ObjectRecordUpdateEvent,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { AIRCALL_LINK_PAST_CALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { AircallPastCallLinkingService } from 'src/logic-functions/services/aircall-past-call-linking.service';
import { type AircallPastCallLinkJob } from 'src/logic-functions/types/aircall-past-call-link-job.type';
import { buildPhoneHandle } from 'src/logic-functions/utils/build-phone-handle.util';
import {
  getPersonPhoneDigits,
  type PersonPhones,
} from 'src/logic-functions/utils/get-person-phone-digits.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

type PersonWithPhones = { id: string; phones?: PersonPhones | null };

type PersonEvent = Pick<
  | ObjectRecordCreateEvent<PersonWithPhones>
  | ObjectRecordUpdateEvent<PersonWithPhones>,
  'properties'
>;

const mapPersonIdByHandle = (events: PersonEvent[]): Map<string, string> =>
  new Map(
    events.flatMap(({ properties: { after: person } }) =>
      getPersonPhoneDigits(person.phones)
        .map(buildPhoneHandle)
        .filter(isDefined)
        .map((handle): [string, string] => [handle, person.id]),
    ),
  );

const queuePastCallsOrThrow = async ({
  personIdByHandle,
  after,
}: {
  personIdByHandle: Map<string, string>;
  after?: string;
}): Promise<number> => {
  const { callers, endCursor } =
    await new AircallPastCallLinkingService().findUnlinkedCallersPageOrThrow({
      handles: [...personIdByHandle.keys()],
      after,
    });
  const jobs = callers.flatMap(({ id, handle }) => {
    const personId = personIdByHandle.get(handle ?? '');

    if (!isDefined(personId)) {
      return [];
    }

    const payload: AircallPastCallLinkJob = { callParticipantId: id, personId };

    return [{ payload }];
  });

  if (isNonEmptyArray(jobs)) {
    await enqueueJobs({
      logicFunctionUniversalIdentifier:
        AIRCALL_LINK_PAST_CALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      jobs,
      // Paced per workspace: a call takes up to 7 of the 500 requests a minute that all workspaces share
      limiter: { max: 30, durationMs: 60_000 },
    });
  }

  return isDefined(endCursor)
    ? jobs.length +
        (await queuePastCallsOrThrow({ personIdByHandle, after: endCursor }))
    : jobs.length;
};

export const aircallLinkPastCallsHandler = async ({
  events,
}: Pick<DatabaseEventBatchPayload<PersonEvent>, 'events'>): Promise<{
  queuedCallCount: number;
}> => {
  const personIdByHandle = mapPersonIdByHandle(events);

  if (personIdByHandle.size === 0) {
    return { queuedCallCount: 0 };
  }

  return {
    queuedCallCount: await queuePastCallsOrThrow({ personIdByHandle }).catch(
      (error: unknown) => {
        throw new RetryableLogicFunctionError(
          `[aircall] Could not find past calls of saved people: ${toErrorMessage(error)}`,
        );
      },
    ),
  };
};
