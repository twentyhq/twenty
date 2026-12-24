import { isNonEmptyArray } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { AircallPersonMatchingService } from 'src/logic-functions/services/aircall-person-matching.service';
import { AircallTeammateMatchingService } from 'src/logic-functions/services/aircall-teammate-matching.service';
import { AircallCallSyncError } from 'src/logic-functions/types/aircall-call-sync-error';
import { type AircallCall } from 'src/logic-functions/types/aircall-call.type';
import { type TwentyCallParticipant } from 'src/logic-functions/types/twenty-call-participant.type';
import { buildTwentyCallFields } from 'src/logic-functions/utils/build-twenty-call-fields.util';
import { buildTwentyCallParticipants } from 'src/logic-functions/utils/build-twenty-call-participants.util';
import { computeAircallRecordId } from 'src/logic-functions/utils/compute-aircall-record-id.util';
import { getApplicationIdOrThrow } from 'src/logic-functions/utils/get-application-id-or-throw.util';

export type AircallCallSyncOutcome = 'SAVED' | 'SKIPPED_DELETED';

export class AircallCallSyncService {
  private readonly coreApiClient = new CoreApiClient();
  private readonly personMatchingService = new AircallPersonMatchingService();
  private readonly teammateMatchingService =
    new AircallTeammateMatchingService();
  private readonly applicationId = getApplicationIdOrThrow();

  async saveCallOrThrow(call: AircallCall): Promise<AircallCallSyncOutcome> {
    const id = computeAircallRecordId(`call:${call.id}`);

    // An upsert would restore a call that someone deleted in Twenty
    if (await this.isCallDeletedOrThrow(id)) {
      return 'SKIPPED_DELETED';
    }

    const person = await this.personMatchingService.findPersonByPhoneOrThrow(
      call.externalNumber,
    );

    await this.coreApiClient.mutation({
      createCall: {
        __args: {
          data: {
            id,
            applicationId: this.applicationId,
            ...buildTwentyCallFields({
              call,
              personName: person?.name ?? null,
            }),
          },
          upsert: true,
        },
        id: true,
      },
    });

    await this.createMissingParticipantsOrThrow(
      buildTwentyCallParticipants({
        call,
        callId: id,
        personId: person?.id ?? null,
        workspaceMemberId:
          await this.teammateMatchingService.findWorkspaceMemberIdByEmailOrThrow(
            call.teammateEmail,
          ),
      }),
    );

    return 'SAVED';
  }

  // Only adds, so a repeated event never undoes a participant that someone changed or deleted
  private async createMissingParticipantsOrThrow(
    participants: TwentyCallParticipant[],
  ): Promise<void> {
    const { callParticipants } = await this.coreApiClient.query({
      callParticipants: {
        __args: {
          filter: {
            id: { in: participants.map(({ id }) => id) },
            or: [
              { deletedAt: { is: 'NULL' } },
              { deletedAt: { is: 'NOT_NULL' } },
            ],
          },
          first: participants.length,
        },
        edges: { node: { id: true } },
      },
    });

    if (!isDefined(callParticipants)) {
      throw new AircallCallSyncError({
        message: 'Call participants query returned no connection',
      });
    }

    const existingIds = callParticipants.edges.map(
      ({ node }: { node: { id: string } }) => node.id,
    );
    const missingParticipants = participants.filter(
      ({ id }) => !existingIds.includes(id),
    );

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

  private async isCallDeletedOrThrow(id: string): Promise<boolean> {
    const { calls } = await this.coreApiClient.query({
      calls: {
        __args: {
          filter: { id: { eq: id }, deletedAt: { is: 'NOT_NULL' } },
          first: 1,
        },
        edges: { node: { id: true } },
      },
    });

    if (!isDefined(calls)) {
      throw new AircallCallSyncError({
        message: 'Calls query returned no connection',
      });
    }

    return isNonEmptyArray(calls.edges);
  }
}
