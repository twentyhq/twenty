import { createAttachmentWithFile } from 'test/integration/ai/utils/create-attachment-with-file.util';
import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
import { readDevSeedSampleFile } from 'test/integration/ai/utils/read-dev-seed-sample-file.util';
import { readFileThroughMcp } from 'test/integration/ai/utils/read-file-through-mcp.util';
import { uploadFileWithDirectUpload } from 'test/integration/graphql/utils/upload-file-with-direct-upload.util';
import { deleteRecordsByIds } from 'test/integration/utils/delete-records-by-ids';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const ONE_PIXEL_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAAABJRU5ErkJggg==',
  'base64',
);

describe('read_file through MCP (integration)', () => {
  const createdAttachmentIds: string[] = [];
  const createdNoteIds: string[] = [];

  const attachDocument = async ({
    filename,
    content,
  }: {
    filename: string;
    content: Buffer;
  }) => {
    const attachment = await createAttachmentWithFile({ filename, content });

    createdAttachmentIds.push(attachment.attachmentId);

    return attachment;
  };

  const attachFile = (filename: string) =>
    attachDocument({ filename, content: ONE_PIXEL_PNG });

  beforeAll(() => {
    jest.useRealTimers();
  });

  afterAll(async () => {
    await deleteRecordsByIds('attachment', createdAttachmentIds);
    await deleteRecordsByIds('note', createdNoteIds);
  });

  it('should return an image of a record as MCP image content', async () => {
    const { attachmentId, fileId } = await attachFile('logo.png');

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

  it('should refuse a file that is not in the given record', async () => {
    const { attachmentId: otherAttachmentId, fileId: otherRecordFileId } =
      await attachFile('confidential.png');
    const { attachmentId } = await attachFile('public.png');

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

  describe('files read as text', () => {
    const readFileTextPartThroughMcp = async (
      toolArguments: Record<string, unknown>,
    ) => {
      const result = await readFileThroughMcp(toolArguments);
      const [toolOutputBlock] = result.content;

      expect(toolOutputBlock.type).toBe('text');

      return {
        isError: result.isError,
        toolOutput: JSON.parse(
          toolOutputBlock.type === 'text' ? toolOutputBlock.text : '{}',
        ),
      };
    };

    it('should give an MCP client the text of a PDF', async () => {
      const { attachmentId, fileId } = await attachDocument({
        filename: 'contract.pdf',
        content: await readDevSeedSampleFile('sample-contract.pdf'),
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
        text: '[Page 1 of 1]\nSample Contract Document',
      });
    });

    it('should read the sheets of an Excel workbook', async () => {
      const { attachmentId, fileId } = await attachDocument({
        filename: 'budget.xlsx',
        content: await readDevSeedSampleFile('budget-2024.xlsx'),
      });

      const { isError, toolOutput } = await readFileTextPartThroughMcp({
        objectName: 'attachment',
        recordId: attachmentId,
        fieldName: 'file',
        fileId,
      });

      expect(isError).toBe(false);
      expect(toolOutput.result.text).toMatch(/^The workbook has \d+ sheets?:/);
    });

    it('should read a long CSV one part at a time', async () => {
      const rows = Array.from(
        { length: 5_000 },
        (_, rowIndex) => `Company ${rowIndex},${rowIndex * 100}`,
      );
      const { attachmentId, fileId } = await attachDocument({
        filename: 'deals.csv',
        content: Buffer.from(['name,amount', ...rows].join('\n')),
      });

      const fileArguments = {
        objectName: 'attachment',
        recordId: attachmentId,
        fieldName: 'file',
        fileId,
      };

      const firstPart = await readFileTextPartThroughMcp(fileArguments);

      expect(firstPart.isError).toBe(false);
      expect(firstPart.toolOutput.result.text).toMatch(/^name,amount\n/);
      expect(firstPart.toolOutput.result.nextOffset).toBeGreaterThan(0);

      const secondPart = await readFileTextPartThroughMcp({
        ...fileArguments,
        offset: firstPart.toolOutput.result.nextOffset,
      });

      expect(secondPart.isError).toBe(false);
      expect(secondPart.toolOutput.result.nextOffset).toBeUndefined();
      expect(
        `${firstPart.toolOutput.result.text}${secondPart.toolOutput.result.text}`,
      ).toBe(['name,amount', ...rows].join('\n'));
    });

    it('should tell an MCP client a file type cannot be read as text', async () => {
      const { attachmentId, fileId } = await attachDocument({
        filename: 'deck.pptx',
        content: await readDevSeedSampleFile('presentation.pptx'),
      });

      const { isError, toolOutput } = await readFileTextPartThroughMcp({
        objectName: 'attachment',
        recordId: attachmentId,
        fieldName: 'file',
        fileId,
      });

      expect(isError).toBe(true);
      expect(toolOutput.error).toContain('cannot be read as text');
    });
  });
});
