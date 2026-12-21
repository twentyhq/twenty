import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import { buildAlloCallTitleAndTimes } from 'src/logic-functions/utils/build-allo-call-title-and-times.util';
import { buildAlloCallTranscript } from 'src/logic-functions/utils/build-allo-call-transcript.util';
import { computeAlloRecordId } from 'src/logic-functions/utils/compute-allo-record-id.util';
import { importAlloRecordingAudioOrThrow } from 'src/logic-functions/utils/import-allo-recording-audio.util';
import { AlloSyncError } from 'src/logic-functions/types/allo-sync-error';
import { type CallRecordingSyncFields } from 'src/logic-functions/types/call-sync-fields.type';

export type AlloSummaryUpdateOutcome = 'UPDATED' | 'SKIPPED_OLDER';

export type AlloCallRecordingSyncResult = {
  recordingOutcome: 'CREATED' | 'UPDATED' | 'SKIPPED_DELETED' | 'SKIPPED_EMPTY';
  hasAudio: boolean;
};

export type AlloRecordingAudioImportOutcome =
  | 'IMPORTED'
  | 'ALREADY_IMPORTED'
  | 'NOT_FOUND'
  | 'NO_DOWNLOAD_LINK'
  | 'TOO_LARGE';

type CallRecordingNode = {
  id: string;
  audio?: { fileId?: string | null }[] | null;
  alloSummaryVersion?: number | null;
};

const toRichText = (
  markdown: string,
): NonNullable<CallRecordingSyncFields['summary']> => ({
  blocknote: null,
  markdown,
});

export const getAlloCallRecordingId = (alloCallId: string): string =>
  computeAlloRecordId(`call-recording:${alloCallId}`);

export class AlloCallRecordingSyncService {
  private readonly coreApiClient = new CoreApiClient();

  async syncRecordingOrThrow({
    call,
    callId,
    personName,
  }: {
    call: AlloCallCompletedEvent;
    callId: string;
    personName: string | null;
  }): Promise<AlloCallRecordingSyncResult> {
    if (
      !call.hasRecording &&
      !isNonEmptyArray(call.transcriptions) &&
      !isNonEmptyString(call.summary)
    ) {
      return { recordingOutcome: 'SKIPPED_EMPTY', hasAudio: false };
    }

    const recordingId = getAlloCallRecordingId(call.id);

    if (
      isDefined(
        await this.findRecordingOrThrow({ recordingId, isTrashed: true }),
      )
    ) {
      return { recordingOutcome: 'SKIPPED_DELETED', hasAudio: false };
    }

    const existingRecording = await this.findRecordingOrThrow({ recordingId });
    const isSummaryEdited = isDefined(existingRecording?.alloSummaryVersion);
    const fields: CallRecordingSyncFields = {
      ...buildAlloCallTitleAndTimes({ call, personName }),
      status: 'COMPLETED',
      externalRecordingId: call.id,
      callId,
      transcript: buildAlloCallTranscript({ call, personName }),
      ...(isNonEmptyString(call.summary) &&
        !isSummaryEdited && { summary: toRichText(call.summary) }),
    };
    const recordingOutcome = await this.upsertRecordingOrThrow({
      recordingId,
      fields,
      isExisting: isDefined(existingRecording),
    });

    return {
      recordingOutcome,
      hasAudio: isNonEmptyArray(existingRecording?.audio),
    };
  }

  async updateSummaryOrThrow({
    alloCallId,
    summary,
    version,
  }: {
    alloCallId: string;
    summary: string;
    version: number;
  }): Promise<AlloSummaryUpdateOutcome> {
    const recordingId = getAlloCallRecordingId(alloCallId);
    const { updateCallRecordings } = await this.coreApiClient.mutation({
      updateCallRecordings: {
        __args: {
          filter: {
            id: { eq: recordingId },
            or: [
              { alloSummaryVersion: { is: 'NULL' } },
              { alloSummaryVersion: { lt: version } },
            ],
          },
          data: { summary: toRichText(summary), alloSummaryVersion: version },
        },
        id: true,
      },
    });

    if (isNonEmptyArray(updateCallRecordings)) {
      return 'UPDATED';
    }

    if (
      isDefined(await this.findRecordingOrThrow({ recordingId })) ||
      isDefined(
        await this.findRecordingOrThrow({ recordingId, isTrashed: true }),
      )
    ) {
      return 'SKIPPED_OLDER';
    }

    // Thrown so Twenty retries the delivery while call.completed may still be creating the recording
    throw new AlloSyncError({
      message: `the recording of Allo call ${alloCallId} does not exist yet`,
    });
  }

  async importAudioOrThrow({
    alloCallId,
    recordingDownloadUrl,
    findRecordingDownloadUrlOrThrow,
  }: {
    alloCallId: string;
    recordingDownloadUrl: string | null;
    findRecordingDownloadUrlOrThrow: () => Promise<string | null>;
  }): Promise<AlloRecordingAudioImportOutcome> {
    const recordingId = getAlloCallRecordingId(alloCallId);
    const recording = await this.findRecordingOrThrow({ recordingId });

    if (!isDefined(recording)) {
      return 'NOT_FOUND';
    }

    if (isNonEmptyArray(recording.audio)) {
      return 'ALREADY_IMPORTED';
    }

    const downloadUrl =
      recordingDownloadUrl ?? (await findRecordingDownloadUrlOrThrow());

    if (!isDefined(downloadUrl)) {
      console.warn(
        `[allo] Allo gave no download link for the recording of call ${alloCallId}`,
      );

      return 'NO_DOWNLOAD_LINK';
    }

    const audio = await importAlloRecordingAudioOrThrow(downloadUrl);

    if (!isDefined(audio)) {
      console.warn(
        `[allo] Skipped the recording of call ${alloCallId}: it is too large to import`,
      );

      return 'TOO_LARGE';
    }

    await this.updateRecordingOrThrow({ recordingId, fields: { audio } });

    return 'IMPORTED';
  }

  private async findRecordingOrThrow({
    recordingId,
    isTrashed = false,
  }: {
    recordingId: string;
    isTrashed?: boolean;
  }): Promise<CallRecordingNode | null> {
    const { callRecordings } = await this.coreApiClient.query({
      callRecordings: {
        __args: {
          filter: {
            id: { eq: recordingId },
            ...(isTrashed && { deletedAt: { is: 'NOT_NULL' } }),
          },
          first: 1,
        },
        edges: {
          node: { id: true, audio: { fileId: true }, alloSummaryVersion: true },
        },
      },
    });

    if (!isDefined(callRecordings)) {
      throw new AlloSyncError({
        message: 'Call recordings query returned no connection',
      });
    }

    return callRecordings.edges[0]?.node ?? null;
  }

  private async upsertRecordingOrThrow({
    recordingId,
    fields,
    isExisting,
  }: {
    recordingId: string;
    fields: CallRecordingSyncFields;
    isExisting: boolean;
  }): Promise<'CREATED' | 'UPDATED'> {
    if (isExisting) {
      await this.updateRecordingOrThrow({ recordingId, fields });

      return 'UPDATED';
    }

    try {
      await this.coreApiClient.mutation({
        createCallRecording: {
          __args: { data: { id: recordingId, ...fields } },
          id: true,
        },
      });

      return 'CREATED';
    } catch (error) {
      if (!isDefined(await this.findRecordingOrThrow({ recordingId }))) {
        throw error;
      }

      await this.updateRecordingOrThrow({ recordingId, fields });

      return 'UPDATED';
    }
  }

  private async updateRecordingOrThrow({
    recordingId,
    fields,
  }: {
    recordingId: string;
    fields: CallRecordingSyncFields;
  }): Promise<void> {
    await this.coreApiClient.mutation({
      updateCallRecording: {
        __args: { id: recordingId, data: fields },
        id: true,
      },
    });
  }
}
