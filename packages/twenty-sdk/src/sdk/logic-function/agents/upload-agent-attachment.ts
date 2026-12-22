import { type RunAgentMessageAttachment } from 'twenty-shared/application';

import { postGraphqlRequest } from '@/sdk/logic-function/utils/post-graphql-request.util';

const CALLER = 'uploadAgentAttachment';

const CREATE_AGENT_CHAT_FILE_UPLOAD_MUTATION = `
  mutation CreateAgentChatFileUpload($filename: String!, $size: Float!) {
    createFileUpload(filename: $filename, size: $size, fileFolder: AgentChat) {
      fileId
      uploadUrl
      contentType
    }
  }
`;

const COMPLETE_AGENT_CHAT_FILE_UPLOAD_MUTATION = `
  mutation CompleteAgentChatFileUpload($fileId: String!) {
    completeFileUpload(fileId: $fileId) {
      id
    }
  }
`;

type AgentChatFileUploadTarget = {
  fileId: string;
  uploadUrl: string;
  contentType: string;
};

export const uploadAgentAttachment = async ({
  filename,
  content,
  signal,
}: {
  filename: string;
  content: Uint8Array<ArrayBuffer>;
  signal?: AbortSignal;
}): Promise<Required<RunAgentMessageAttachment>> => {
  const { createFileUpload: uploadTarget } = await postGraphqlRequest<
    { filename: string; size: number },
    { createFileUpload: AgentChatFileUploadTarget }
  >({
    query: CREATE_AGENT_CHAT_FILE_UPLOAD_MUTATION,
    variables: { filename, size: content.byteLength },
    caller: CALLER,
    signal,
  });

  const uploadResponse = await fetch(uploadTarget.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': uploadTarget.contentType },
    body: content,
    signal,
  });

  if (!uploadResponse.ok) {
    throw new Error(
      `${CALLER}() failed: upload answered HTTP ${uploadResponse.status} ${uploadResponse.statusText}`,
    );
  }

  const { completeFileUpload: uploadedFile } = await postGraphqlRequest<
    { fileId: string },
    { completeFileUpload: { id: string } }
  >({
    query: COMPLETE_AGENT_CHAT_FILE_UPLOAD_MUTATION,
    variables: { fileId: uploadTarget.fileId },
    caller: CALLER,
    signal,
  });

  return { fileId: uploadedFile.id, filename };
};
