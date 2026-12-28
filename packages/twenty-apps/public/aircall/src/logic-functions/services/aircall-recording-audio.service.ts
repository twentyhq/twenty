import { isNonEmptyArray } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { AircallWebhookRegistrationService } from 'src/logic-functions/services/aircall-webhook-registration.service';
import { AircallCallSyncError } from 'src/logic-functions/types/aircall-call-sync-error';
import { computeTwentyCallRecordingId } from 'src/logic-functions/utils/compute-twenty-call-recording-id.util';
import { importAircallAudioOrThrow } from 'src/logic-functions/utils/import-aircall-audio-or-throw.util';

export type AircallAudioImportOutcome =
  'IMPORTED' | 'ALREADY_IMPORTED' | 'RECORDING_DELETED' | 'NO_AUDIO';

type TwentyCallRecordingNode = {
  id: string;
  audio?: { fileId?: string | null }[] | null;
};

export class AircallRecordingAudioService {
  private readonly coreApiClient = new CoreApiClient();
  private readonly registrationService: AircallWebhookRegistrationService;

  constructor(connectedAccountId: string) {
    this.registrationService = new AircallWebhookRegistrationService(
      connectedAccountId,
    );
  }

  async importAudioOrThrow(
    aircallCallId: string,
  ): Promise<AircallAudioImportOutcome> {
    const recording = await this.findRecordingOrThrow(
      computeTwentyCallRecordingId(aircallCallId),
    );

    if (!isDefined(recording)) {
      return 'RECORDING_DELETED';
    }

    if (isNonEmptyArray(recording.audio)) {
      return 'ALREADY_IMPORTED';
    }

    // Read now because Aircall's audio links expire after an hour
    const aircallApiService =
      await this.registrationService.getAircallApiServiceOrThrow();
    const audioUrl =
      await aircallApiService.findCallAudioUrlOrThrow(aircallCallId);

    if (!isDefined(audioUrl)) {
      return 'NO_AUDIO';
    }

    const audioFile = await importAircallAudioOrThrow(audioUrl);

    await this.coreApiClient.mutation({
      updateCallRecording: {
        __args: { id: recording.id, data: { audio: [audioFile] } },
        id: true,
      },
    });

    return 'IMPORTED';
  }

  private async findRecordingOrThrow(
    id: string,
  ): Promise<TwentyCallRecordingNode | null> {
    const { callRecordings } = await this.coreApiClient.query({
      callRecordings: {
        __args: { filter: { id: { eq: id } }, first: 1 },
        edges: { node: { id: true, audio: { fileId: true } } },
      },
    });

    if (!isDefined(callRecordings)) {
      throw new AircallCallSyncError({
        message: 'Call recordings query returned no connection',
      });
    }

    return callRecordings.edges[0]?.node ?? null;
  }
}
