import { isArray, isNull } from '@sniptt/guards';
import { MetadataApiClient } from 'twenty-client-sdk/metadata';
import { STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'twenty-sdk/define';
import { isDefined } from 'twenty-sdk/utils';

import { uploadOrThrow } from 'src/logic-functions/utils/upload-or-throw.util';
import { AlloSyncError } from 'src/logic-functions/types/allo-sync-error';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';
import { type CallRecordingAudioFile } from 'src/logic-functions/types/call-sync-fields.type';

const RECORDING_FILE_NAME = 'recording.mp3';
// Under the 900 second limit of allo-import-recording
const TRANSFER_TIMEOUT_MILLISECONDS = 840_000;
const MAX_RECORDING_SIZE_BYTES = 500 * 1024 * 1024;

const describeFetchFailure = (error: unknown): string => {
  const cause =
    error instanceof Error && 'cause' in error ? error.cause : undefined;

  if (!(cause instanceof Error)) {
    return toErrorMessage(error);
  }

  const code = 'code' in cause ? `${String(cause.code)} ` : '';
  const reasons =
    'errors' in cause && isArray(cause.errors)
      ? cause.errors.map(toErrorMessage).join('; ')
      : cause.message;

  return `${toErrorMessage(error)}: ${code}${reasons}`;
};

const readContentLength = (response: Response): number | null => {
  const header = response.headers.get('content-length');
  const sizeBytes = isNull(header) ? Number.NaN : Number(header.trim());

  return Number.isFinite(sizeBytes) && sizeBytes >= 0 ? sizeBytes : null;
};

export const importAlloRecordingAudioOrThrow = async (
  downloadUrl: string,
): Promise<CallRecordingAudioFile[] | null> => {
  const signal = AbortSignal.timeout(TRANSFER_TIMEOUT_MILLISECONDS);
  const download = await fetch(downloadUrl, { signal }).catch(
    (error: unknown) => {
      throw new AlloSyncError({
        message: `downloading the Allo recording from ${new URL(downloadUrl).host} failed: ${describeFetchFailure(error)}`,
      });
    },
  );
  const sizeBytes = readContentLength(download);

  if (!download.ok || !isDefined(download.body) || !isDefined(sizeBytes)) {
    await download.body?.cancel();

    throw new AlloSyncError({
      message: `downloading the Allo recording answered HTTP ${download.status}${isDefined(sizeBytes) ? '' : ' without a content length'}`,
    });
  }

  if (sizeBytes > MAX_RECORDING_SIZE_BYTES) {
    await download.body.cancel();

    return null;
  }

  const metadataClient = new MetadataApiClient();
  const { createFileUpload: uploadTarget } = await metadataClient
    .mutation({
      createFileUpload: {
        __args: {
          filename: RECORDING_FILE_NAME,
          size: sizeBytes,
          fileFolder: 'FilesField',
          fieldMetadataUniversalIdentifier:
            STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.callRecording.fields.audio
              .universalIdentifier,
        },
        fileId: true,
        uploadUrl: true,
        contentType: true,
      },
    })
    .catch(async (error: unknown) => {
      await download.body?.cancel();

      throw error;
    });

  if (!isDefined(uploadTarget)) {
    await download.body.cancel();

    throw new AlloSyncError({
      message: 'createFileUpload returned no upload target',
    });
  }

  await uploadOrThrow({
    body: download.body,
    sizeBytes,
    uploadUrl: uploadTarget.uploadUrl,
    contentType: uploadTarget.contentType,
    signal,
  });

  const { completeFileUpload } = await metadataClient.mutation({
    completeFileUpload: {
      __args: { fileId: uploadTarget.fileId },
      id: true,
    },
  });

  if (!isDefined(completeFileUpload?.id)) {
    throw new AlloSyncError({
      message: 'completeFileUpload returned no file id',
    });
  }

  return [{ fileId: completeFileUpload.id, label: RECORDING_FILE_NAME }];
};
