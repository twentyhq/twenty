import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import request from 'supertest';
import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
import { uploadFileWithDirectUpload } from 'test/integration/graphql/utils/upload-file-with-direct-upload.util';
import { deleteRecordsByIds } from 'test/integration/utils/delete-records-by-ids';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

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

const readSampleFile = (filename: string) =>
  readFile(
    join(
      __dirname,
      '../../../../src/engine/workspace-manager/dev-seeder/data/sample-files',
      filename,
    ),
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
  const createdNoteIds: string[] = [];

  const attachFile = async ({
    filename,
    content = ONE_PIXEL_PNG,
  }: {
    filename: string;
    content?: Buffer;
  }) => {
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

    createdAttachmentIds.push(created.result.id);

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

  beforeAll(() => {
    jest.useRealTimers();
  });

  afterAll(async () => {
    await deleteRecordsByIds('attachment', createdAttachmentIds);
    await deleteRecordsByIds('note', createdNoteIds);
  });

  it('should return an image of a record as MCP image content', async () => {
    const { attachmentId, fileId } = await attachFile({
      filename: 'logo.png',
    });

    const result = await readFileThroughMcp({
      objectName: 'attachment',
      recordId: attachmentId,
      fieldName: 'file',
      fileId,
    });

    expect(result.isError).toBe(false);
    expect(result.content).toContainEqual({
      type: 'image',
      data: ONE_PIXEL_PNG.toString('base64'),
      mimeType: 'image/png',
    });
  });

  it('should return an image from the files of a rich text field', async () => {
    const [noteBodyField] = await globalThis.testDataSource.query(
      `SELECT id FROM core."fieldMetadata"
         WHERE "workspaceId" = $1 AND "universalIdentifier" = $2`,
      [
        SEED_APPLE_WORKSPACE_ID,
        STANDARD_OBJECTS.note.fields.bodyV2.universalIdentifier,
      ],
    );

    const uploadedFile = await uploadFileWithDirectUpload({
      filename: 'diagram.png',
      content: ONE_PIXEL_PNG,
      fileFolder: 'FilesField',
      fieldMetadataId: noteBodyField.id,
    });

    const created = await executeToolThroughMcp<{ id: string }>({
      toolName: 'create_one_note',
      toolArguments: {
        title: 'Note with an image',
        bodyV2: {
          markdown: 'See the diagram',
          files: [{ fileId: uploadedFile.id, label: 'diagram.png' }],
        },
      },
    });

    jestExpectToBeDefined(created.result);

    createdNoteIds.push(created.result.id);

    const saved = await executeToolThroughMcp<{
      records: { bodyV2: { files: { fileId: string }[] } }[];
    }>({
      toolName: 'find_one_note',
      toolArguments: { id: created.result.id, select: ['bodyV2'] },
    });

    jestExpectToBeDefined(saved.result);

    const result = await readFileThroughMcp({
      objectName: 'note',
      recordId: created.result.id,
      fieldName: 'bodyV2',
      fileId: saved.result.records[0].bodyV2.files[0].fileId,
    });

    expect(result.isError).toBe(false);
    expect(result.content).toContainEqual({
      type: 'image',
      data: ONE_PIXEL_PNG.toString('base64'),
      mimeType: 'image/png',
    });
  });

  it('should return the text of a PDF as MCP text content', async () => {
    const { attachmentId, fileId } = await attachFile({
      filename: 'contract.pdf',
      content: await readSampleFile('sample-contract.pdf'),
    });

    const result = await readFileThroughMcp({
      objectName: 'attachment',
      recordId: attachmentId,
      fieldName: 'file',
      fileId,
    });

    expect(result.isError).toBe(false);
    expect(result.content).toContainEqual({
      type: 'text',
      text: 'Content of contract.pdf:\nSample Contract Document',
    });
  });

  it('should return the text of an Excel workbook in the tool result', async () => {
    const { attachmentId, fileId } = await attachFile({
      filename: 'budget.xlsx',
      content: await readSampleFile('budget-2024.xlsx'),
    });

    const result = await readFileThroughMcp({
      objectName: 'attachment',
      recordId: attachmentId,
      fieldName: 'file',
      fileId,
    });

    const [firstBlock] = result.content;

    expect(result.isError).toBe(false);
    expect(firstBlock.type).toBe('text');
    expect(
      firstBlock.type === 'text' ? JSON.parse(firstBlock.text).result : null,
    ).toEqual({
      text: 'Sheet: Sheet1\nBudget 2024\nItem,Amount\nRevenue,"$100,000"',
    });
  });

  it('should refuse a file that is not in the given record', async () => {
    const { attachmentId: otherAttachmentId, fileId: otherRecordFileId } =
      await attachFile({ filename: 'confidential.png' });
    const { attachmentId } = await attachFile({ filename: 'public.png' });

    const ownRecordResult = await readFileThroughMcp({
      objectName: 'attachment',
      recordId: otherAttachmentId,
      fieldName: 'file',
      fileId: otherRecordFileId,
    });

    expect(ownRecordResult.isError).toBe(false);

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
