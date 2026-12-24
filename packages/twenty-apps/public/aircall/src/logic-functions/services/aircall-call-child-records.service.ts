import { isNonEmptyArray } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { AircallCallSyncError } from 'src/logic-functions/types/aircall-call-sync-error';
import { type MatchedPerson } from 'src/logic-functions/types/matched-person.type';
import { type TwentyCallParticipant } from 'src/logic-functions/types/twenty-call-participant.type';
import { buildRecordsWithDeletedFilter } from 'src/logic-functions/utils/build-records-with-deleted-filter.util';
import { buildTwentyCallTargets } from 'src/logic-functions/utils/build-twenty-call-targets.util';
import { excludeExistingRecordsOrThrow } from 'src/logic-functions/utils/exclude-existing-records-or-throw.util';

const OPPORTUNITIES_PER_CALL = 100;

// Only adds, so a repeated event never undoes a link that someone changed or deleted
export class AircallCallChildRecordsService {
  private readonly coreApiClient = new CoreApiClient();

  async createMissingParticipantsOrThrow(
    participants: TwentyCallParticipant[],
  ): Promise<void> {
    const { callParticipants } = await this.coreApiClient.query({
      callParticipants: {
        __args: {
          filter: buildRecordsWithDeletedFilter(participants),
          first: participants.length,
        },
        edges: { node: { id: true } },
      },
    });
    const missingParticipants = excludeExistingRecordsOrThrow({
      records: participants,
      existingRecords: callParticipants,
    });

    if (!isNonEmptyArray(missingParticipants)) {
      return;
    }

    await this.coreApiClient.mutation({
      createCallParticipants: {
        __args: { data: missingParticipants },
        id: true,
      },
    });
  }

  // The same targets that Twenty gives emails and meetings
  async createMissingTargetsOrThrow({
    callId,
    person,
  }: {
    callId: string;
    person: Pick<MatchedPerson, 'id' | 'companyId'>;
  }): Promise<void> {
    const targets = buildTwentyCallTargets({
      callId,
      person,
      opportunityIds: await this.findOpportunityIdsOrThrow(person.id),
    });
    const { callTargets } = await this.coreApiClient.query({
      callTargets: {
        __args: {
          filter: buildRecordsWithDeletedFilter(targets),
          first: targets.length,
        },
        edges: { node: { id: true } },
      },
    });
    const missingTargets = excludeExistingRecordsOrThrow({
      records: targets,
      existingRecords: callTargets,
    });

    if (!isNonEmptyArray(missingTargets)) {
      return;
    }

    await this.coreApiClient.mutation({
      createCallTargets: { __args: { data: missingTargets }, id: true },
    });
  }

  private async findOpportunityIdsOrThrow(personId: string): Promise<string[]> {
    const { opportunities } = await this.coreApiClient.query({
      opportunities: {
        __args: {
          filter: { pointOfContactId: { eq: personId } },
          first: OPPORTUNITIES_PER_CALL,
        },
        edges: { node: { id: true } },
      },
    });

    if (!isDefined(opportunities)) {
      throw new AircallCallSyncError({
        message: 'Opportunities query returned no connection',
      });
    }

    return opportunities.edges.map(
      ({ node }: { node: { id: string } }) => node.id,
    );
  }
}
