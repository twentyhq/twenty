import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_EXTERNAL_PARTY_ROLE_BY_CALL_DIRECTION } from 'src/constants/allo-external-party-role-by-call-direction.constant';
import { ALLO_INTERRUPTED_CLAIM_RESUME_WINDOW_MILLISECONDS } from 'src/constants/allo-link-past-calls.constant';
import { AlloCallChildRecordsService } from 'src/logic-functions/services/allo-call-child-records.service';
import { AlloSyncError } from 'src/logic-functions/types/allo-sync-error';
import { type CallDirection } from 'src/logic-functions/types/call-sync-fields.type';
import { getApplicationIdOrThrow } from 'src/logic-functions/utils/get-application-id-or-throw.util';
import {
  getPersonPhoneDigits,
  type PersonPhones,
} from 'src/logic-functions/utils/get-person-phone-digits.util';
import { normalizePhoneHandle } from 'src/logic-functions/utils/normalize-phone-handle.util';

const PARTICIPANTS_PER_PAGE = 200;

export type LinkablePerson = PersonPhones & { id: string };

type CallerParticipant = {
  id: string;
  callId: string;
  handle?: string;
  personId?: string | null;
};

type ClaimedParticipant = Pick<CallerParticipant, 'id' | 'callId'>;

export type AlloPastCallLinkingResult = {
  linkedParticipantCount: number;
  createdTargetCount: number;
};

const CALLER_SIDE_FILTER = {
  or: (
    Object.keys(ALLO_EXTERNAL_PARTY_ROLE_BY_CALL_DIRECTION) as CallDirection[]
  ).map((direction) => ({
    role: { eq: ALLO_EXTERNAL_PARTY_ROLE_BY_CALL_DIRECTION[direction] },
    call: { direction: { eq: direction } },
  })),
};

const NOTHING_LINKED: AlloPastCallLinkingResult = {
  linkedParticipantCount: 0,
  createdTargetCount: 0,
};

const sumLinkingResults = (
  results: AlloPastCallLinkingResult[],
): AlloPastCallLinkingResult =>
  results.reduce(
    (total, result) => ({
      linkedParticipantCount:
        total.linkedParticipantCount + result.linkedParticipantCount,
      createdTargetCount: total.createdTargetCount + result.createdTargetCount,
    }),
    NOTHING_LINKED,
  );

const mapPersonIdByHandle = (people: LinkablePerson[]): Map<string, string> => {
  const personIdByHandle = new Map<string, string>();

  for (const person of people) {
    for (const handle of getPersonPhoneDigits(person)
      .map(normalizePhoneHandle)
      .filter(isNonEmptyString)) {
      if (!personIdByHandle.has(handle)) {
        personIdByHandle.set(handle, person.id);
      }
    }
  }

  return personIdByHandle;
};

export class AlloPastCallLinkingService {
  private readonly coreApiClient = new CoreApiClient();
  private readonly callChildRecordsService = new AlloCallChildRecordsService();
  private readonly applicationId = getApplicationIdOrThrow();

  async linkPastCallsOfPeopleOrThrow(
    personIds: string[],
  ): Promise<AlloPastCallLinkingResult> {
    const { people } = await this.coreApiClient.query({
      people: {
        __args: { filter: { id: { in: personIds } }, first: personIds.length },
        edges: {
          node: {
            id: true,
            phones: {
              primaryPhoneNumber: true,
              primaryPhoneCallingCode: true,
              additionalPhones: { number: true, callingCode: true },
            },
          },
        },
      },
    });

    if (!isDefined(people)) {
      throw new AlloSyncError({
        message: 'People query returned no connection',
      });
    }

    return this.linkPastCallsOrThrow(
      people.edges.map((edge: { node: LinkablePerson }) => edge.node),
    );
  }

  async linkPastCallsOrThrow(
    people: LinkablePerson[],
  ): Promise<AlloPastCallLinkingResult> {
    const personIdByHandle = mapPersonIdByHandle(people);

    if (!isNonEmptyArray(people)) {
      return NOTHING_LINKED;
    }

    return this.linkPageOrThrow({
      personIdByHandle,
      personIds: people.map(({ id }) => id),
      after: undefined,
    });
  }

  private async linkPageOrThrow({
    personIdByHandle,
    personIds,
    after,
  }: {
    personIdByHandle: Map<string, string>;
    personIds: string[];
    after: string | undefined;
  }): Promise<AlloPastCallLinkingResult> {
    const { participants, endCursor } = await this.findParticipantsPageOrThrow({
      handles: [...personIdByHandle.keys()],
      personIds,
      after,
    });
    const participantsByPersonId = new Map<string, CallerParticipant[]>();

    for (const participant of participants) {
      const matchedPersonId = isDefined(participant.handle)
        ? personIdByHandle.get(participant.handle)
        : undefined;
      const personId = participant.personId ?? matchedPersonId;

      if (isDefined(personId)) {
        participantsByPersonId.set(personId, [
          ...(participantsByPersonId.get(personId) ?? []),
          participant,
        ]);
      }
    }

    const callIdsByPersonId = new Map<string, string[]>();
    let linkedParticipantCount = 0;

    for (const [personId, personParticipants] of participantsByPersonId) {
      const { callIds, newlyClaimedCount } = await this.claimCallsOrThrow({
        personId,
        participants: personParticipants,
      });

      linkedParticipantCount += newlyClaimedCount;

      if (isNonEmptyArray(callIds)) {
        callIdsByPersonId.set(personId, callIds);
      }
    }

    // Filing the whole page at once keeps a large batch within the application's API rate limit
    const pageResult = {
      linkedParticipantCount,
      createdTargetCount:
        await this.callChildRecordsService.createMissingRecordsOrThrow({
          collection: 'callTargets',
          records: await this.callChildRecordsService.buildCallTargetsOrThrow({
            callIdsByPersonId,
          }),
        }),
    };

    if (!isNonEmptyString(endCursor)) {
      return pageResult;
    }

    return sumLinkingResults([
      pageResult,
      await this.linkPageOrThrow({
        personIdByHandle,
        personIds,
        after: endCursor,
      }),
    ]);
  }

  // Callers recently linked to these people are read too, even if the number changed since, so a retry files the calls an interrupted run claimed
  private async findParticipantsPageOrThrow({
    handles,
    personIds,
    after,
  }: {
    handles: string[];
    personIds: string[];
    after: string | undefined;
  }): Promise<{
    participants: CallerParticipant[];
    endCursor: string | undefined;
  }> {
    const { callParticipants } = await this.coreApiClient.query({
      callParticipants: {
        __args: {
          filter: {
            and: [
              {
                or: [
                  ...(isNonEmptyArray(handles)
                    ? [
                        {
                          handle: { in: handles },
                          personId: { is: 'NULL' as const },
                        },
                      ]
                    : []),
                  {
                    personId: { in: personIds },
                    updatedAt: {
                      gte: new Date(
                        Date.now() -
                          ALLO_INTERRUPTED_CLAIM_RESUME_WINDOW_MILLISECONDS,
                      ).toISOString(),
                    },
                  },
                ],
              },
              { call: { applicationId: { eq: this.applicationId } } },
              CALLER_SIDE_FILTER,
            ],
          },
          // Keeps a person's callers together, so each page claims once per person
          orderBy: [{ handle: 'AscNullsLast' }],
          first: PARTICIPANTS_PER_PAGE,
          ...(isDefined(after) ? { after } : {}),
        },
        edges: {
          node: { id: true, callId: true, handle: true, personId: true },
        },
        pageInfo: { hasNextPage: true, endCursor: true },
      },
    });

    if (!isDefined(callParticipants)) {
      throw new AlloSyncError({
        message: 'Call participants query returned no connection',
      });
    }

    const { hasNextPage, endCursor } = callParticipants.pageInfo;

    if (hasNextPage && !isNonEmptyString(endCursor)) {
      throw new AlloSyncError({
        message: 'Call participants query has a next page but no cursor',
      });
    }

    return {
      participants: callParticipants.edges.map(
        (edge: { node: CallerParticipant }) => edge.node,
      ),
      endCursor: hasNextPage ? endCursor : undefined,
    };
  }

  // Claiming first keeps a concurrent run for another person off these calls
  private async claimCallsOrThrow({
    personId,
    participants,
  }: {
    personId: string;
    participants: Pick<CallerParticipant, 'id' | 'callId' | 'personId'>[];
  }): Promise<{ callIds: string[]; newlyClaimedCount: number }> {
    const unlinkedParticipantIds = participants
      .filter((participant) => !isDefined(participant.personId))
      .map(({ id }) => id);
    const newlyClaimedParticipants = isNonEmptyArray(unlinkedParticipantIds)
      ? await this.claimParticipantsOrThrow({
          participantIds: unlinkedParticipantIds,
          personId,
        })
      : [];
    const callIds = new Set([
      ...participants
        .filter((participant) => participant.personId === personId)
        .map(({ callId }) => callId),
      ...newlyClaimedParticipants.map(({ callId }) => callId),
    ]);

    return {
      callIds: [...callIds],
      newlyClaimedCount: newlyClaimedParticipants.length,
    };
  }

  private async claimParticipantsOrThrow({
    participantIds,
    personId,
  }: {
    participantIds: string[];
    personId: string;
  }): Promise<ClaimedParticipant[]> {
    const { updateCallParticipants } = await this.coreApiClient.mutation({
      updateCallParticipants: {
        __args: {
          filter: {
            id: { in: participantIds },
            personId: { is: 'NULL' },
          },
          data: { personId },
        },
        id: true,
        callId: true,
      },
    });
    const claimedParticipants: ClaimedParticipant[] | null | undefined =
      updateCallParticipants;

    if (!isDefined(claimedParticipants)) {
      throw new AlloSyncError({
        message: 'Update call participants returned no records',
      });
    }

    return claimedParticipants;
  }
}
