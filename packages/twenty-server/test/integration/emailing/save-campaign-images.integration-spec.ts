import request from 'supertest';
import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
import { uploadFileWithDirectUpload } from 'test/integration/graphql/utils/upload-file-with-direct-upload.util';
import { findFieldMetadataIdByName } from 'test/integration/utils/find-field-metadata-id-by-name.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { isDefined } from 'twenty-shared/utils';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';

const MESSAGE_CAMPAIGN_TABLE = `"${getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID)}"."messageCampaign"`;

const PNG_CONTENT = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

const PERMANENT_IMAGE_URL_PATTERN = /\/file\/email-image\/[\w-]+\?token=/;

describe('Saving a campaign draft with images', () => {
  const campaignIds: string[] = [];

  const saveCampaign = async (content: Record<string, unknown>[]) => {
    const output = await executeToolThroughMcp<{ campaignId: string }>({
      toolName: 'save_campaign',
      toolArguments: { subject: 'Hello', body: { type: 'doc', content } },
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    if (isDefined(output.result)) {
      campaignIds.push(output.result.campaignId);
    }

    return output;
  };

  const readSavedContent = async (campaignId: string | undefined) => {
    const [campaign] = await testDataSource.query(
      `SELECT "bodyTemplate" FROM ${MESSAGE_CAMPAIGN_TABLE} WHERE "id" = $1`,
      [campaignId],
    );

    return JSON.parse(campaign.bodyTemplate).content;
  };

  const downloadImage = (imageUrl: string) => {
    const { pathname, search } = new URL(imageUrl);

    return request(global.app.getHttpServer()).get(`${pathname}${search}`);
  };

  const uploadChatFile = ({
    filename,
    content,
  }: {
    filename: string;
    content: Buffer;
  }) =>
    uploadFileWithDirectUpload({
      filename,
      content,
      fileFolder: 'AgentChat',
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

  afterAll(async () => {
    await testDataSource.query(
      `DELETE FROM ${MESSAGE_CAMPAIGN_TABLE} WHERE "id" = ANY($1)`,
      [campaignIds],
    );
  });

  it('should give an uploaded chat image a permanent address', async () => {
    const chatFile = await uploadChatFile({
      filename: 'cover.png',
      content: PNG_CONTENT,
    });

    const output = await saveCampaign([
      { type: 'image', attrs: { fileId: chatFile.id, src: '', alt: 'Cover' } },
    ]);

    expect(output.error).toBeUndefined();

    const [image] = await readSavedContent(output.result?.campaignId);

    expect(image.attrs.alt).toBe('Cover');
    expect(image.attrs.fileId).not.toBe(chatFile.id);
    expect(image.attrs.src).toMatch(PERMANENT_IMAGE_URL_PATTERN);

    const response = await downloadImage(image.attrs.src);

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('image/png');
    expect(Buffer.compare(response.body, PNG_CONTENT)).toBe(0);
  });

  it('should replace an expiring file address in an image and in raw html', async () => {
    const chatFile = await uploadChatFile({
      filename: 'header.png',
      content: PNG_CONTENT,
    });

    expect(chatFile.url).toContain('/file/agent-chat/');

    const output = await saveCampaign([
      { type: 'image', attrs: { src: chatFile.url } },
      { type: 'html', attrs: { html: `<img src="${chatFile.url}">` } },
    ]);

    expect(output.error).toBeUndefined();

    const [image, html] = await readSavedContent(output.result?.campaignId);

    expect(image.attrs.src).toMatch(PERMANENT_IMAGE_URL_PATTERN);
    expect(html.attrs.html).toMatch(PERMANENT_IMAGE_URL_PATTERN);
  });

  it('should accept a file of a record by its signed address but not by its id', async () => {
    const recordFile = await uploadFileWithDirectUpload({
      filename: 'record.png',
      content: PNG_CONTENT,
      fileFolder: 'FilesField',
      fieldMetadataId: await findFieldMetadataIdByName({
        objectMetadataId: await findObjectMetadataIdByName('attachment'),
        fieldName: 'file',
      }),
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    const outputById = await saveCampaign([
      { type: 'image', attrs: { fileId: recordFile.id, src: '' } },
    ]);

    expect(outputById.success).toBe(false);
    expect(outputById.error).toContain(recordFile.id);

    const outputBySignedUrl = await saveCampaign([
      { type: 'image', attrs: { src: recordFile.url } },
    ]);

    expect(outputBySignedUrl.error).toBeUndefined();

    const [image] = await readSavedContent(
      outputBySignedUrl.result?.campaignId,
    );

    expect(image.attrs.src).toMatch(PERMANENT_IMAGE_URL_PATTERN);
  });

  it.each([
    [
      'another image is refused',
      undefined,
      [{ type: 'image', attrs: { src: '[[HEADER_IMAGE_URL]]' } }],
    ],
    ['the campaign does not exist', '3f0c2f7e-9a53-4a0e-8f1c-6f2b1f6f0a12', []],
  ])(
    'should delete the copied images when %s',
    async (_description, campaignId, otherContent) => {
      const chatFile = await uploadChatFile({
        filename: 'banner.png',
        content: PNG_CONTENT,
      });
      const countEmailImages = async () => {
        const [{ count }] = await testDataSource.query(
          `SELECT COUNT(*)::int AS count FROM core."file" WHERE "workspaceId" = $1 AND "path" LIKE 'email-image/%'`,
          [SEED_APPLE_WORKSPACE_ID],
        );

        return count;
      };
      const emailImageCountBefore = await countEmailImages();

      const output = await executeToolThroughMcp<{ campaignId: string }>({
        toolName: 'save_campaign',
        toolArguments: {
          id: campaignId,
          body: {
            type: 'doc',
            content: [
              { type: 'image', attrs: { fileId: chatFile.id, src: '' } },
              ...otherContent,
            ],
          },
        },
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });

      expect(output.success).toBe(false);
      expect(await countEmailImages()).toBe(emailImageCountBefore);
    },
  );

  it('should keep the stored image when the saved body is sent back', async () => {
    const chatFile = await uploadChatFile({
      filename: 'footer.png',
      content: PNG_CONTENT,
    });
    const firstOutput = await saveCampaign([
      { type: 'image', attrs: { fileId: chatFile.id, src: '' } },
    ]);
    const savedContent = await readSavedContent(firstOutput.result?.campaignId);

    const secondOutput = await saveCampaign(savedContent);

    expect(secondOutput.error).toBeUndefined();

    const [image] = await readSavedContent(secondOutput.result?.campaignId);

    expect(image.attrs.fileId).toBe(savedContent[0].attrs.fileId);
  });

  it('should keep public and personalized image addresses as written', async () => {
    const content = [
      {
        type: 'image',
        attrs: { fileId: null, src: 'https://cdn.example.com/logo.png' },
      },
      {
        type: 'html',
        attrs: {
          html: '<img src="https://cdn.example.com/open.gif?person={{personId}}">',
        },
      },
    ];

    const output = await saveCampaign(content);

    expect(output.error).toBeUndefined();
    expect(await readSavedContent(output.result?.campaignId)).toEqual(content);
  });

  it.each([
    ['an empty address', { type: 'image', attrs: { src: '' } }],
    [
      'a placeholder',
      { type: 'image', attrs: { src: '[[HEADER_IMAGE_URL]]' } },
    ],
    [
      'a placeholder in raw html',
      { type: 'html', attrs: { html: '<img src="[[HEADER_IMAGE_URL]]">' } },
    ],
    [
      'a browser-only address',
      {
        type: 'image',
        attrs: { src: 'blob:https://crm.example.com/0f3d4c1e' },
      },
    ],
  ])('should refuse an image with %s', async (_description, node) => {
    const output = await saveCampaign([node]);

    expect(output.success).toBe(false);
    expect(output.error).toContain('cannot be loaded by recipients');
  });

  it('should refuse a file that is not an image', async () => {
    const chatFile = await uploadChatFile({
      filename: 'notes.txt',
      content: Buffer.from('not an image'),
    });

    const output = await saveCampaign([
      { type: 'image', attrs: { fileId: chatFile.id, src: '' } },
    ]);

    expect(output.success).toBe(false);
    expect(output.error).toContain(chatFile.id);
  });

  it('should refuse a file that does not exist', async () => {
    const output = await saveCampaign([
      {
        type: 'image',
        attrs: { fileId: '3f0c2f7e-9a53-4a0e-8f1c-6f2b1f6f0a11', src: '' },
      },
    ]);

    expect(output.success).toBe(false);
    expect(output.error).toContain('3f0c2f7e-9a53-4a0e-8f1c-6f2b1f6f0a11');
  });
});
