import { type MetadataApiClient } from 'twenty-client-sdk/metadata';
import { isDefined } from 'twenty-sdk/utils';

const AGENT_CHAT_FILE_FOLDER = 'AgentChat';

export const uploadFileToAgentChatOrThrow = async ({
  metadataClient,
  fileName,
  bytes,
  timeoutMs,
}: {
  metadataClient: Pick<InstanceType<typeof MetadataApiClient>, 'mutation'>;
  fileName: string;
  bytes: Uint8Array<ArrayBuffer>;
  timeoutMs: number;
}): Promise<string> => {
  const { createFileUpload: uploadTarget } = await metadataClient.mutation({
    createFileUpload: {
      __args: {
        filename: fileName,
        size: bytes.byteLength,
        fileFolder: AGENT_CHAT_FILE_FOLDER,
      },
      fileId: true,
      uploadUrl: true,
      contentType: true,
    },
  });

  if (!isDefined(uploadTarget)) {
    throw new Error('createFileUpload did not return an upload target');
  }

  const uploadResponse = await fetch(uploadTarget.uploadUrl, {
    method: 'PUT',
    headers: { 'content-type': uploadTarget.contentType },
    body: new Blob([bytes], { type: uploadTarget.contentType }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!uploadResponse.ok) {
    throw new Error(`upload failed with status ${uploadResponse.status}`);
  }

  const { completeFileUpload: uploadedFile } = await metadataClient.mutation({
    completeFileUpload: {
      __args: { fileId: uploadTarget.fileId },
      id: true,
    },
  });

  if (!isDefined(uploadedFile?.id)) {
    throw new Error('completeFileUpload did not return a file id');
  }

  return uploadedFile.id;
};
