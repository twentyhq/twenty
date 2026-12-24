import { MetadataApiClient } from 'twenty-client-sdk/metadata';
import { uploadOrThrow } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { CALL_RECORDING_AUDIO_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { AircallCallSyncError } from 'src/logic-functions/types/aircall-call-sync-error';
import { type TwentyAudioFile } from 'src/logic-functions/types/twenty-audio-file.type';

const AUDIO_FILE_NAME = 'recording.mp3';
// Under the 900 second limit of aircall-import-recording
const TRANSFER_TIMEOUT_MILLISECONDS = 840_000;

export const importAircallAudioOrThrow = async (
  audioUrl: string,
): Promise<TwentyAudioFile> => {
  const signal = AbortSignal.timeout(TRANSFER_TIMEOUT_MILLISECONDS);
  const { ok, status, headers, body } = await fetch(audioUrl, { signal });
  const sizeBytes = Number(headers.get('content-length'));

  if (!ok || !isDefined(body) || !(sizeBytes > 0)) {
    await body?.cancel();

    throw new AircallCallSyncError({
      message: `Audio download answered HTTP ${status} with content length ${sizeBytes}`,
    });
  }

  const metadataApiClient = new MetadataApiClient();
  const { createFileUpload: upload } = await metadataApiClient
    .mutation({
      createFileUpload: {
        __args: {
          filename: AUDIO_FILE_NAME,
          size: sizeBytes,
          fileFolder: 'FilesField',
          fieldMetadataUniversalIdentifier:
            CALL_RECORDING_AUDIO_FIELD_UNIVERSAL_IDENTIFIER,
        },
        fileId: true,
        uploadUrl: true,
        contentType: true,
      },
    })
    .catch(async (error: unknown) => {
      await body.cancel();

      throw error;
    });

  await uploadOrThrow({
    body,
    sizeBytes,
    uploadUrl: upload.uploadUrl,
    contentType: upload.contentType,
    signal,
  });
  await metadataApiClient.mutation({
    completeFileUpload: { __args: { fileId: upload.fileId }, id: true },
  });

  return { fileId: upload.fileId, label: AUDIO_FILE_NAME };
};
