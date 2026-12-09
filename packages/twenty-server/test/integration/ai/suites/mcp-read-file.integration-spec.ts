import { randomUUID } from 'node:crypto';

import request from 'supertest';
import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
import { uploadFileWithDirectUpload } from 'test/integration/graphql/utils/upload-file-with-direct-upload.util';
import { deleteRecordsByIds } from 'test/integration/utils/delete-records-by-ids';

type McpReadFileCallResult = {
  content: Array<
    | { type: 'text'; text: string }
    | { type: 'image'; data: string; mimeType: string }
  >;
  isError?: boolean;
};

const CONTRACT_PDF = [
  '%PDF-1.4',
  '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
  '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
  '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj',
  '4 0 obj << >> stream',
  'BT /F1 12 Tf 72 720 Td (Notice period: 90 days, clause 12.2) Tj ET',
  'endstream endobj',
  '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
  'trailer << /Root 1 0 R >>',
  '%%EOF',
].join('\n');

const ONE_PIXEL_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

const readFileThroughMcp = async (
  toolArguments: Record<string, unknown>,
): Promise<McpReadFileCallResult> => {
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

const getTextOf = (result: McpReadFileCallResult) =>
  result.content
    .map((block) => (block.type === 'text' ? block.text : ''))
    .join('\n');

describe('read_file through MCP (integration)', () => {
  const createdAttachmentIds: string[] = [];

  const attachFile = async (
    filename: string,
    content: Buffer,
  ): Promise<{ attachmentId: string; fileId: string }> => {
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

    expect(created.success).toBe(true);

    const attachmentId = created.result?.id as string;

    createdAttachmentIds.push(attachmentId);

    return { attachmentId, fileId: uploadedFile.id };
  };

  const fileOf = (attachmentId: string) => ({
    objectName: 'attachment',
    recordId: attachmentId,
    fieldName: 'file',
  });

  beforeAll(() => {
    jest.useRealTimers();
  });

  afterAll(async () => {
    await deleteRecordsByIds('attachment', createdAttachmentIds);
  });

  it('should return the text of a PDF attached to a record', async () => {
    const { attachmentId } = await attachFile(
      'contract.pdf',
      Buffer.from(CONTRACT_PDF),
    );

    const result = await readFileThroughMcp(fileOf(attachmentId));

    expect(result.isError).toBe(false);
    expect(getTextOf(result)).toContain('[Page 1 of 1]');
    expect(getTextOf(result)).toContain('Notice period: 90 days, clause 12.2');
  });

  it('should return an image as MCP image content', async () => {
    const { attachmentId } = await attachFile(
      'logo.png',
      Buffer.from(ONE_PIXEL_PNG_BASE64, 'base64'),
    );

    const result = await readFileThroughMcp(fileOf(attachmentId));

    expect(result.isError).toBe(false);
    expect(result.content).toContainEqual({
      type: 'image',
      data: ONE_PIXEL_PNG_BASE64,
      mimeType: 'image/png',
    });
  });

  it('should read a long file in parts, continuing from the offset it gives', async () => {
    const longText = 'Line of the master services agreement.\n'.repeat(1000);
    const { attachmentId } = await attachFile(
      'agreement.txt',
      Buffer.from(longText),
    );

    const firstPart = await readFileThroughMcp(fileOf(attachmentId));

    expect(getTextOf(firstPart)).toContain(
      'Call read_file again with offset 30000',
    );

    const secondPart = await readFileThroughMcp({
      ...fileOf(attachmentId),
      offset: 30000,
    });

    expect(getTextOf(secondPart)).toContain(
      `Characters 30000 to ${longText.length} of ${longText.length}.`,
    );
    expect(getTextOf(secondPart)).not.toContain('Call read_file again');
  });

  it('should refuse a file type it cannot read', async () => {
    const { attachmentId } = await attachFile(
      'diagram.svg',
      Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>'),
    );

    const result = await readFileThroughMcp(fileOf(attachmentId));

    expect(result.isError).toBe(true);
    expect(getTextOf(result)).toContain('is not supported');
  });

  it('should refuse a file that is not in the given record', async () => {
    const { fileId: confidentialFileId } = await attachFile(
      'confidential.txt',
      Buffer.from('Confidential terms'),
    );
    const { attachmentId: otherAttachmentId } = await attachFile(
      'public.txt',
      Buffer.from('Public terms'),
    );

    const result = await readFileThroughMcp({
      ...fileOf(otherAttachmentId),
      fileId: confidentialFileId,
    });

    expect(result.isError).toBe(true);
    expect(getTextOf(result)).not.toContain('Confidential terms');
  });

  it('should refuse a record that does not exist', async () => {
    const result = await readFileThroughMcp(fileOf(randomUUID()));

    expect(result.isError).toBe(true);
  });
});
