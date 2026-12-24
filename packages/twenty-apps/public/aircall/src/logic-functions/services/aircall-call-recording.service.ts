import { isNonEmptyArray } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { AircallWebhookRegistrationService } from 'src/logic-functions/services/aircall-webhook-registration.service';
import { AircallCallSyncError } from 'src/logic-functions/types/aircall-call-sync-error';
import { buildRecordsWithDeletedFilter } from 'src/logic-functions/utils/build-records-with-deleted-filter.util';
import { computeAircallRecordId } from 'src/logic-functions/utils/compute-aircall-record-id.util';
import { computeTwentyCallId } from 'src/logic-functions/utils/compute-twenty-call-id.util';
import { getApplicationIdOrThrow } from 'src/logic-functions/utils/get-application-id-or-throw.util';
import { importAircallAudioOrThrow } from 'src/logic-functions/utils/import-aircall-audio-or-throw.util';

export type AircallCallRecordingOutcome =
  'SAVED' | 'ALREADY_SAVED' | 'SKIPPED_DELETED' | 'NOT_IN_AIRCALL';

type TwentyCallNode = {
  id: string;
  title?: string | null;
  startedAt?: string | null;
  endedAt?: string | null;
};

export class AircallCallRecordingService {
  private readonly coreApiClient = new CoreApiClient();
  private readonly applicationId = getApplicationIdOrThrow();
  private readonly registrationService: AircallWebhookRegistrationService;

  constructor(connectedAccountId: string) {
    this.registrationService = new AircallWebhookRegistrationService(
      connectedAccountId,
    );
  }

  async importAudioOrThrow(
    aircallCallId: string,
  ): Promise<AircallCallRecordingOutcome> {
    const id = computeAircallRecordId(`call-recording:${aircallCallId}`);

    if (await this.isRecordingSavedOrThrow(id)) {
      return 'ALREADY_SAVED';
    }

    const call = await this.findCallOrThrow(computeTwentyCallId(aircallCallId));

    if (!isDefined(call)) {
      return 'SKIPPED_DELETED';
    }

    // Read now because Aircall's audio links expire after an hour
    const aircallApiService =
      await this.registrationService.getAircallApiServiceOrThrow();
    const audioUrl =
      await aircallApiService.findCallAudioUrlOrThrow(aircallCallId);

    if (!isDefined(audioUrl)) {
      return 'NOT_IN_AIRCALL';
    }

    await this.coreApiClient.mutation({
      createCallRecording: {
        __args: {
          data: {
            id,
            applicationId: this.applicationId,
            callId: call.id,
            title: call.title,
            startedAt: call.startedAt,
            endedAt: call.endedAt,
            status: 'COMPLETED',
            externalRecordingId: aircallCallId,
            audio: [await importAircallAudioOrThrow(audioUrl)],
          },
        },
        id: true,
      },
    });

    return 'SAVED';
  }

  private async isRecordingSavedOrThrow(id: string): Promise<boolean> {
    const { callRecordings } = await this.coreApiClient.query({
      callRecordings: {
        __args: { filter: buildRecordsWithDeletedFilter([{ id }]), first: 1 },
        edges: { node: { id: true } },
      },
    });

    if (!isDefined(callRecordings)) {
      throw new AircallCallSyncError({
        message: 'Call recordings query returned no connection',
      });
    }

    return isNonEmptyArray(callRecordings.edges);
  }

  private async findCallOrThrow(id: string): Promise<TwentyCallNode | null> {
    const { calls } = await this.coreApiClient.query({
      calls: {
        __args: { filter: { id: { eq: id } }, first: 1 },
        edges: {
          node: { id: true, title: true, startedAt: true, endedAt: true },
        },
      },
    });

    if (!isDefined(calls)) {
      throw new AircallCallSyncError({
        message: 'Calls query returned no connection',
      });
    }

    return calls.edges[0]?.node ?? null;
  }
}
