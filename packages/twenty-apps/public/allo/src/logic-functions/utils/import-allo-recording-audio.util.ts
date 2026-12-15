import { isNonEmptyString } from '@sniptt/guards';
import { MetadataApiClient } from 'twenty-client-sdk/metadata';
import { STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'twenty-sdk/define';
import { isDefined } from 'twenty-sdk/utils';

export type CallRecordingAudioFile = { fileId: string; label: string };

const RECORDING_FILE_NAME = 'recording.mp3';
const DOWNLOAD_TIMEOUT_MILLISECONDS = 60_000;
// shortcut: the file is held in memory, so recordings past this size are skipped; stream it like the call recorder to lift the cap
const MAX_RECORDING_SIZE_BYTES = 100 * 1024 * 1024;

// Returns null for a recording too large to import, which a retry would not change
export const importAlloRecordingAudioOrThrow = async (
  downloadUrl: string,
): Promise<CallRecordingAudioFile[] | null> => {
  const response = await fetch(downloadUrl, {
    signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MILLISECONDS),
  });

  if (!response.ok) {
    throw new Error(
      `downloading the Allo recording answered HTTP ${response.status}`,
    );
  }

  const declaredSize = Number(response.headers.get('content-length'));

  if (declaredSize > MAX_RECORDING_SIZE_BYTES) {
    await response.body?.cancel();

    return null;
  }

  const recording = await response.arrayBuffer();

  if (recording.byteLength > MAX_RECORDING_SIZE_BYTES) {
    return null;
  }

  const metadataClient = new MetadataApiClient();
  const { createFileUpload: uploadTarget } = await metadataClient.mutation({
    createFileUpload: {
      __args: {
        filename: RECORDING_FILE_NAME,
        size: recording.byteLength,
        fileFolder: 'FilesField',
        fieldMetadataUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.callRecording.fields.audio
            .universalIdentifier,
      },
      fileId: true,
      uploadUrl: true,
      contentType: true,
    },
  });

  if (!isDefined(uploadTarget)) {
    throw new Error('createFileUpload returned no upload target');
  }

  const upload = await fetch(uploadTarget.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': uploadTarget.contentType },
    body: recording,
    signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MILLISECONDS),
  });

  if (!upload.ok) {
    throw new Error(`uploading the recording answered HTTP ${upload.status}`);
  }

  const { completeFileUpload } = await metadataClient.mutation({
    completeFileUpload: {
      __args: { fileId: uploadTarget.fileId },
      id: true,
    },
  });

  if (!isNonEmptyString(completeFileUpload?.id)) {
    throw new Error('completeFileUpload returned no file id');
  }

  return [{ fileId: completeFileUpload.id, label: RECORDING_FILE_NAME }];
};
