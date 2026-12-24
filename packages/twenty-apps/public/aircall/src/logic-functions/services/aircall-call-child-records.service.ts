import { isNonEmptyArray } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { AircallCallSyncError } from 'src/logic-functions/types/aircall-call-sync-error';
import { type MatchedPerson } from 'src/logic-functions/types/matched-person.type';
import { type TwentyCallParticipant } from 'src/logic-functions/types/twenty-call-participant.type';
import { type TwentyCallRecording } from 'src/logic-functions/types/twenty-call-recording.type';
import { buildRecordsWithDeletedFilter } from 'src/logic-functions/utils/build-records-with-deleted-filter.util';
import { buildTwentyCallTargets } from 'src/logic-functions/utils/build-twenty-call-targets.util';
import {
  excludeExistingRecordsOrThrow,
  type ExistingRecords,
} from 'src/logic-functions/utils/exclude-existing-records-or-throw.util';

const OPPORTUNITIES_PER_CALL = 100;

// Only adds, so a repeated event never undoes a link that someone changed or deleted
export class AircallCallChildRecordsService {
  private readonly coreApiClient = new CoreApiClient();

  async createMissingParticipantsOrThrow(
    participants: TwentyCallParticipant[],
  ): Promise<void> {
    await this.createMissingRecordsOrThrow({
      records: participants,
      findRecords: async (__args) => {
        const { callParticipants } = await this.coreApiClient.query({
          callParticipants: { __args, edges: { node: { id: true } } },
        });

        return callParticipants;
      },
      createRecords: (data) =>
        this.coreApiClient.mutation({
          createCallParticipants: { __args: { data }, id: true },
        }),
    });
  }

  async createMissingRecordingOrThrow(
    recording: TwentyCallRecording,
  ): Promise<void> {
    await this.createMissingRecordsOrThrow({
      records: [recording],
      findRecords: async (__args) => {
        const { callRecordings } = await this.coreApiClient.query({
          callRecordings: { __args, edges: { node: { id: true } } },
        });

        return callRecordings;
      },
      createRecords: (data) =>
        this.coreApiClient.mutation({
          createCallRecordings: { __args: { data }, id: true },
        }),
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

    await this.createMissingRecordsOrThrow({
      records: targets,
      findRecords: async (__args) => {
        const { callTargets } = await this.coreApiClient.query({
          callTargets: { __args, edges: { node: { id: true } } },
        });

        return callTargets;
      },
      createRecords: (data) =>
        this.coreApiClient.mutation({
          createCallTargets: { __args: { data }, id: true },
        }),
    });
  }

  private async createMissingRecordsOrThrow<TRecord extends { id: string }>({
    records,
    findRecords,
    createRecords,
  }: {
    records: TRecord[];
    findRecords: (args: {
      filter: ReturnType<typeof buildRecordsWithDeletedFilter>;
      first: number;
    }) => Promise<ExistingRecords | null | undefined>;
    createRecords: (records: TRecord[]) => Promise<object>;
  }): Promise<void> {
    const missingRecords = excludeExistingRecordsOrThrow({
      records,
      existingRecords: await findRecords({
        filter: buildRecordsWithDeletedFilter(records),
        first: records.length,
      }),
    });

    if (isNonEmptyArray(missingRecords)) {
      await createRecords(missingRecords);
    }
  }

  private async findOpportunityIdsOrThrow(personId: string): Promise<string[]> {
    const { opportunities } = await this.coreApiClient.query({
      opportunities: {
        __args: {
          filter: { pointOfContactId: { eq: personId } },
          first: OPPORTUNITIES_PER_CALL,
        },
        edges: { node: { id: true } },
        pageInfo: { hasNextPage: true },
      },
    });

    if (!isDefined(opportunities)) {
      throw new AircallCallSyncError({
        message: 'Opportunities query returned no connection',
      });
    }

    if (opportunities.pageInfo.hasNextPage) {
      console.warn(
        `[aircall] Person ${personId} has more than ${OPPORTUNITIES_PER_CALL} opportunities, so the call is not added to the others`,
      );
    }

    return opportunities.edges.map(
      ({ node }: { node: { id: string } }) => node.id,
    );
  }
}
