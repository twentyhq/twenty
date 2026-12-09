import { randomUUID } from 'node:crypto';

import request from 'supertest';
import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
import { uploadFileWithDirectUpload } from 'test/integration/graphql/utils/upload-file-with-direct-upload.util';
import { deleteRecordsByIds } from 'test/integration/utils/delete-records-by-ids';

type McpCallResult = {
  content: Array<
    | { type: 'text'; text: string }
    | { type: 'image'; data: string; mimeType: string }
  >;
  isError?: boolean;
};

const ONE_PIXEL_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAAABJRU5ErkJggg==',
  'base64',
);

const readFileThroughMcp = async (
  toolArguments: Record<string, unknown>,
): Promise<McpCallResult> => {
  const response = await request(`http://localhost:${APP_PORT}`)
    .post('/mcp')
    .set('Authorization', `Bearer ${API_KEY_ACCESS_TOKEN}`)
    .set('Content-Type', 'application/json')
    .set('Accept', 'application/json')
    .send(
      JSON.stringify({
        jsonrpc: '2.0',
        method: 'tools/call',
        id: `call-${randomUUID()}`,
        params: { name: 'read_file', arguments: toolArguments },
      }),
    )
    .expect(200);

  return response.body.result;
};

describe('read_file through MCP (integration)', () => {
  const createdAttachmentIds: string[] = [];

  const attachFile = async (filename: string, content: Buffer) => {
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

    const attachmentId = created.result?.id as string;

    createdAttachmentIds.push(attachmentId);

    return { attachmentId, fileId: uploadedFile.id };
  };

  beforeAll(() => {
    jest.useRealTimers();
  });

  afterAll(async () => {
    await deleteRecordsByIds('attachment', createdAttachmentIds);
  });

  it('should return an image of a record as MCP image content', async () => {
    const { attachmentId } = await attachFile('logo.png', ONE_PIXEL_PNG);

    const result = await readFileThroughMcp({
      objectName: 'attachment',
      recordId: attachmentId,
      fieldName: 'file',
    });

    expect(result.isError).toBe(false);
    expect(result.content).toContainEqual({
      type: 'image',
      data: ONE_PIXEL_PNG.toString('base64'),
      mimeType: 'image/png',
    });
  });

  it('should refuse a file that is not in the given record', async () => {
    const { fileId: otherRecordFileId } = await attachFile(
      'confidential.png',
      ONE_PIXEL_PNG,
    );
    const { attachmentId } = await attachFile('public.png', ONE_PIXEL_PNG);

    const result = await readFileThroughMcp({
      objectName: 'attachment',
      recordId: attachmentId,
      fieldName: 'file',
      fileId: otherRecordFileId,
    });

    expect(result.isError).toBe(true);
    expect(result.content.some((block) => block.type === 'image')).toBe(false);
  });
});
