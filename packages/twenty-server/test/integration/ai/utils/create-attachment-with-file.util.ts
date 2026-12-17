import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
import { uploadFileWithDirectUpload } from 'test/integration/graphql/utils/upload-file-with-direct-upload.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';

export const createAttachmentWithFile = async ({
  filename,
  content,
}: {
  filename: string;
  content: Buffer;
}): Promise<{ attachmentId: string; fileId: string }> => {
  const uploadedFile = await uploadFileWithDirectUpload({
    filename,
    content,
    fileFolder: 'AgentChat',
  });

  const created = await executeToolThroughMcp<{ id: string }>({
    toolName: 'create_one_attachment',
    toolArguments: {
      name: filename,
      file: [{ fileId: uploadedFile.id, label: filename }],
    },
  });

  jestExpectToBeDefined(created.result);

  const saved = await executeToolThroughMcp<{
    records: { file: { fileId: string }[] }[];
  }>({
    toolName: 'find_one_attachment',
    toolArguments: { id: created.result.id, select: ['file'] },
  });

  jestExpectToBeDefined(saved.result);

  return {
    attachmentId: created.result.id,
    fileId: saved.result.records[0].file[0].fileId,
  };
};
