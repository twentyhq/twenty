import { isNonEmptyArray } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { AircallCallChildRecordsService } from 'src/logic-functions/services/aircall-call-child-records.service';
import { AircallPersonMatchingService } from 'src/logic-functions/services/aircall-person-matching.service';
import { AircallTeammateMatchingService } from 'src/logic-functions/services/aircall-teammate-matching.service';
import { AircallCallSyncError } from 'src/logic-functions/types/aircall-call-sync-error';
import { type AircallCall } from 'src/logic-functions/types/aircall-call.type';
import { buildTwentyCallFields } from 'src/logic-functions/utils/build-twenty-call-fields.util';
import { buildTwentyCallParticipants } from 'src/logic-functions/utils/build-twenty-call-participants.util';
import { computeAircallRecordId } from 'src/logic-functions/utils/compute-aircall-record-id.util';
import { computeTwentyCallRecordingId } from 'src/logic-functions/utils/compute-twenty-call-recording-id.util';
import { getApplicationIdOrThrow } from 'src/logic-functions/utils/get-application-id-or-throw.util';

export type AircallCallSyncOutcome = 'SAVED' | 'SKIPPED_DELETED';

export class AircallCallSyncService {
  private readonly coreApiClient = new CoreApiClient();
  private readonly childRecordsService = new AircallCallChildRecordsService();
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

    const fields = buildTwentyCallFields({
      call,
      personName: person?.name ?? null,
    });

    await this.coreApiClient.mutation({
      createCall: {
        __args: {
          data: { id, applicationId: this.applicationId, ...fields },
          upsert: true,
        },
        id: true,
      },
    });

    await this.childRecordsService.createMissingParticipantsOrThrow(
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

    if (isDefined(person)) {
      await this.childRecordsService.createMissingTargetsOrThrow({
        callId: id,
        person,
      });
    }

    if (call.hasRecording || call.hasVoicemail) {
      await this.childRecordsService.createMissingRecordingOrThrow({
        id: computeTwentyCallRecordingId(call.id),
        callId: id,
        applicationId: this.applicationId,
        externalRecordingId: call.id,
        status: 'COMPLETED',
        title: fields.title,
        startedAt: fields.startedAt,
        endedAt: fields.endedAt,
      });
    }

    return 'SAVED';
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
