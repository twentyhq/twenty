import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { AircallCallChildRecordsService } from 'src/logic-functions/services/aircall-call-child-records.service';
import { AircallNamesakeMatchingService } from 'src/logic-functions/services/aircall-namesake-matching.service';
import { AircallPersonMatchingService } from 'src/logic-functions/services/aircall-person-matching.service';
import { AircallTeammateMatchingService } from 'src/logic-functions/services/aircall-teammate-matching.service';
import { AircallCallSyncError } from 'src/logic-functions/types/aircall-call-sync-error';
import { type AircallCall } from 'src/logic-functions/types/aircall-call.type';
import { type MatchedPerson } from 'src/logic-functions/types/matched-person.type';
import { buildRecordsWithDeletedFilter } from 'src/logic-functions/utils/build-records-with-deleted-filter.util';
import { buildTwentyCallRecording } from 'src/logic-functions/utils/build-twenty-call-recording.util';
import { buildTwentyCallFields } from 'src/logic-functions/utils/build-twenty-call-fields.util';
import { buildTwentyCallParticipants } from 'src/logic-functions/utils/build-twenty-call-participants.util';
import { computeTwentyCallId } from 'src/logic-functions/utils/compute-twenty-call-id.util';
import { getApplicationIdOrThrow } from 'src/logic-functions/utils/get-application-id-or-throw.util';
import { resolveAircallSettings } from 'src/utils/resolve-aircall-settings.util';

export type AircallCallSyncOutcome = 'SAVED' | 'SKIPPED_DELETED';

export class AircallCallSyncService {
  private readonly coreApiClient = new CoreApiClient();
  private readonly childRecordsService = new AircallCallChildRecordsService();
  private readonly namesakeMatchingService =
    new AircallNamesakeMatchingService();
  private readonly personMatchingService = new AircallPersonMatchingService();
  private readonly teammateMatchingService =
    new AircallTeammateMatchingService();
  private readonly applicationId = getApplicationIdOrThrow();

  async saveCallOrThrow({
    call,
    shouldUpdateExistingCall,
    canCreatePerson,
  }: {
    call: AircallCall;
    shouldUpdateExistingCall: boolean;
    canCreatePerson: boolean;
  }): Promise<AircallCallSyncOutcome> {
    const id = computeTwentyCallId(call.id);
    const existingCall = await this.findCallOrThrow(id);

    // An upsert would restore a call that someone deleted in Twenty
    if (isDefined(existingCall?.deletedAt)) {
      return 'SKIPPED_DELETED';
    }

    const person = await this.findOrCreatePersonOrThrow({
      call,
      canCreatePerson,
    });

    const fields = buildTwentyCallFields({
      call,
      personName: person?.name ?? null,
    });

    if (shouldUpdateExistingCall || !isDefined(existingCall)) {
      await this.coreApiClient.mutation({
        createCall: {
          __args: {
            data: { id, applicationId: this.applicationId, ...fields },
            upsert: true,
          },
          id: true,
        },
      });
    }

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
      await this.childRecordsService.createMissingRecordingOrThrow(
        buildTwentyCallRecording({
          aircallCallId: call.id,
          callId: id,
          applicationId: this.applicationId,
          title: fields.title,
          startedAt: fields.startedAt,
          endedAt: fields.endedAt,
        }),
      );
    }

    return 'SAVED';
  }

  private async findOrCreatePersonOrThrow({
    call,
    canCreatePerson,
  }: {
    call: AircallCall;
    canCreatePerson: boolean;
  }): Promise<MatchedPerson | null> {
    const personWithNumber =
      await this.personMatchingService.findPersonByPhoneOrThrow(
        call.externalNumber,
      );

    if (isDefined(personWithNumber)) {
      return personWithNumber;
    }

    const { isNameMatchingEnabled } = resolveAircallSettings(process.env);
    const namesake = isNameMatchingEnabled
      ? await this.namesakeMatchingService.addNumberToNamesakeOrThrow(call)
      : null;

    if (isDefined(namesake) || !canCreatePerson) {
      return namesake;
    }

    return this.personMatchingService.createPersonOrWarn(call);
  }

  private async findCallOrThrow(
    id: string,
  ): Promise<{ id: string; deletedAt?: string | null } | undefined> {
    const { calls } = await this.coreApiClient.query({
      calls: {
        __args: { filter: buildRecordsWithDeletedFilter([{ id }]), first: 1 },
        edges: { node: { id: true, deletedAt: true } },
      },
    });

    if (!isDefined(calls)) {
      throw new AircallCallSyncError({
        message: 'Calls query returned no connection',
      });
    }

    return calls.edges[0]?.node;
  }
}
