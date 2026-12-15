import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_EXTERNAL_PARTY_ROLE_BY_CALL_DIRECTION } from 'src/constants/allo-external-party-role-by-call-direction.constant';
import { AlloCallChildRecordsService } from 'src/logic-functions/services/allo-call-child-records.service';
import { AlloSyncError } from 'src/logic-functions/types/allo-sync-error';
import { getApplicationIdOrThrow } from 'src/logic-functions/utils/get-application-id-or-throw.util';
import {
  getPersonPhoneDigits,
  type PersonPhones,
} from 'src/logic-functions/utils/get-person-phone-digits.util';
import { normalizePhoneHandle } from 'src/logic-functions/utils/normalize-phone-handle.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

const PARTICIPANTS_PER_PAGE = 200;

export type LinkablePerson = PersonPhones & { id: string };

type UnlinkedParticipant = { id: string; callId: string; handle: string };

type ClaimedParticipant = Pick<UnlinkedParticipant, 'id' | 'callId'>;

export type AlloPastCallLinkingResult = {
  linkedParticipantCount: number;
  createdTargetCount: number;
};

const CALLER_SIDE_FILTER = {
  or: Object.entries(ALLO_EXTERNAL_PARTY_ROLE_BY_CALL_DIRECTION).map(
    ([direction, role]) => ({
      role: { eq: role },
      call: { direction: { eq: direction } },
    }),
  ),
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

  async linkPastCallsOrThrow(
    people: LinkablePerson[],
  ): Promise<AlloPastCallLinkingResult> {
    const personIdByHandle = mapPersonIdByHandle(people);

    if (personIdByHandle.size === 0) {
      return NOTHING_LINKED;
    }

    return this.linkNextPageOrThrow(personIdByHandle);
  }

  // Linked participants leave the filter, so each page is read from the start
  private async linkNextPageOrThrow(
    personIdByHandle: Map<string, string>,
  ): Promise<AlloPastCallLinkingResult> {
    const participants = await this.findUnlinkedParticipantsOrThrow([
      ...personIdByHandle.keys(),
    ]);
    const participantsByPersonId = new Map<string, UnlinkedParticipant[]>();

    for (const participant of participants) {
      const personId = personIdByHandle.get(participant.handle);

      if (isDefined(personId)) {
        participantsByPersonId.set(personId, [
          ...(participantsByPersonId.get(personId) ?? []),
          participant,
        ]);
      }
    }

    const personResults: AlloPastCallLinkingResult[] = [];

    for (const [personId, personParticipants] of participantsByPersonId) {
      personResults.push(
        await this.linkParticipantsOrThrow({
          personId,
          participants: personParticipants,
        }),
      );
    }

    const pageResult = sumLinkingResults(personResults);

    if (
      participants.length < PARTICIPANTS_PER_PAGE ||
      pageResult.linkedParticipantCount === 0
    ) {
      return pageResult;
    }

    return sumLinkingResults([
      pageResult,
      await this.linkNextPageOrThrow(personIdByHandle),
    ]);
  }

  private async findUnlinkedParticipantsOrThrow(
    handles: string[],
  ): Promise<UnlinkedParticipant[]> {
    const { callParticipants } = await this.coreApiClient.query({
      callParticipants: {
        __args: {
          filter: {
            and: [
              { handle: { in: handles } },
              { personId: { is: 'NULL' } },
              { call: { applicationId: { eq: this.applicationId } } },
              CALLER_SIDE_FILTER,
            ],
          },
          first: PARTICIPANTS_PER_PAGE,
        },
        edges: { node: { id: true, callId: true, handle: true } },
      },
    });

    if (!isDefined(callParticipants)) {
      throw new AlloSyncError({
        message: 'Call participants query returned no connection',
      });
    }

    return callParticipants.edges.map(
      (edge: { node: UnlinkedParticipant }) => edge.node,
    );
  }

  // Claiming first keeps a concurrent job for another person off these calls, and a failure releases the claim for the retry
  private async linkParticipantsOrThrow({
    personId,
    participants,
  }: {
    personId: string;
    participants: UnlinkedParticipant[];
  }): Promise<AlloPastCallLinkingResult> {
    const claimedParticipants = await this.setParticipantsPersonOrThrow({
      participantIds: participants.map(({ id }) => id),
      currentPersonId: null,
      personId,
    });

    if (!isNonEmptyArray(claimedParticipants)) {
      return NOTHING_LINKED;
    }

    try {
      const createdTargetCount =
        await this.callChildRecordsService.createMissingRecordsOrThrow({
          collection: 'callTargets',
          records: await this.callChildRecordsService.buildCallTargetsOrThrow({
            callIds: [
              ...new Set(claimedParticipants.map(({ callId }) => callId)),
            ],
            personId,
          }),
        });

      return {
        linkedParticipantCount: claimedParticipants.length,
        createdTargetCount,
      };
    } catch (error) {
      await this.releaseParticipantsOrThrow({
        participantIds: claimedParticipants.map(({ id }) => id),
        personId,
        filingError: error,
      });

      throw error;
    }
  }

  private async releaseParticipantsOrThrow({
    participantIds,
    personId,
    filingError,
  }: {
    participantIds: string[];
    personId: string;
    filingError: unknown;
  }): Promise<void> {
    try {
      await this.setParticipantsPersonOrThrow({
        participantIds,
        currentPersonId: personId,
        personId: null,
      });
    } catch (releaseError) {
      throw new AlloSyncError({
        message: `Could not file calls on person ${personId} (${toErrorMessage(filingError)}), and their callers stay linked without them: ${toErrorMessage(releaseError)}`,
      });
    }
  }

  private async setParticipantsPersonOrThrow({
    participantIds,
    currentPersonId,
    personId,
  }: {
    participantIds: string[];
    currentPersonId: string | null;
    personId: string | null;
  }): Promise<ClaimedParticipant[]> {
    const { updateCallParticipants } = await this.coreApiClient.mutation({
      updateCallParticipants: {
        __args: {
          filter: {
            id: { in: participantIds },
            personId: isDefined(currentPersonId)
              ? { eq: currentPersonId }
              : { is: 'NULL' },
          },
          data: { personId },
        },
        id: true,
        callId: true,
      },
    });
    const updatedParticipants: ClaimedParticipant[] | null | undefined =
      updateCallParticipants;

    if (!isDefined(updatedParticipants)) {
      throw new AlloSyncError({
        message: 'Update call participants returned no records',
      });
    }

    return updatedParticipants;
  }
}
