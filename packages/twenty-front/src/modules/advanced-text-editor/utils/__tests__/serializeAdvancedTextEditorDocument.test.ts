import { Editor, type JSONContent } from '@tiptap/core';

import { CAMPAIGN_BODY_EDITOR_PROFILE } from '@/activities/emails/editor/constants/CampaignBodyEditorProfile';
import { type UploadedImage } from '@/advanced-text-editor/types/UploadedImage';
import { buildAdvancedTextEditorExtensions } from '@/advanced-text-editor/utils/buildAdvancedTextEditorExtensions';
import { insertUploadingImage } from '@/advanced-text-editor/utils/insertUploadingImage';
import { serializeAdvancedTextEditorDocument } from '@/advanced-text-editor/utils/serializeAdvancedTextEditorDocument';
import { syncAdvancedTextEditorState } from '@/advanced-text-editor/utils/syncAdvancedTextEditorState';

jest.mock('@tiptap/react', () => ({
  ...jest.requireActual('@tiptap/react'),
  ReactNodeViewRenderer: () => () => ({}),
}));

const PLACEHOLDER_URL = 'blob:https://crm.example.com/placeholder';
const UPLOADED_IMAGE = {
  fileId: '0c1f2a5e-6b7d-4c8e-9f10-112233445566',
  url: 'https://crm.example.com/file/email-image/logo?token=abc',
};
const IMAGE_FILE = new File(['image'], 'logo.png', { type: 'image/png' });

const originalCreateObjectURL = global.URL.createObjectURL;
const originalRevokeObjectURL = global.URL.revokeObjectURL;

beforeAll(() => {
  global.URL.createObjectURL = jest.fn(() => PLACEHOLDER_URL);
  global.URL.revokeObjectURL = jest.fn();
});

afterAll(() => {
  global.URL.createObjectURL = originalCreateObjectURL;
  global.URL.revokeObjectURL = originalRevokeObjectURL;
});

const createCampaignBodyEditor = (content: JSONContent[]) =>
  new Editor({
    extensions: buildAdvancedTextEditorExtensions({
      profile: CAMPAIGN_BODY_EDITOR_PROFILE,
      context: {},
      placeholder: undefined,
      readonly: false,
    }),
    content: { type: 'doc', content },
  });

const startImageUpload = (editor: Editor) => {
  let finishUpload: (uploadedImage: UploadedImage) => void = () => {};

  insertUploadingImage({
    editor,
    file: IMAGE_FILE,
    pos: 0,
    onImageUpload: () =>
      new Promise((resolve) => {
        finishUpload = resolve;
      }),
  });

  return async () => {
    finishUpload(UPLOADED_IMAGE);
    await new Promise((resolve) => setTimeout(resolve, 0));
  };
};

const PARAGRAPH = {
  type: 'paragraph',
  content: [{ type: 'text', text: 'Join the webinar' }],
};

describe('serializeAdvancedTextEditorDocument', () => {
  it('should leave an image out until its upload is done', async () => {
    const editor = createCampaignBodyEditor([PARAGRAPH]);
    const finishImageUpload = startImageUpload(editor);

    const documentDuringUpload = serializeAdvancedTextEditorDocument(editor);

    expect(documentDuringUpload).toContain('Join the webinar');
    expect(documentDuringUpload).not.toContain('"image"');

    await finishImageUpload();

    expect(serializeAdvancedTextEditorDocument(editor)).toContain(
      UPLOADED_IMAGE.url,
    );

    editor.destroy();
  });

  it('should keep an ongoing upload when the saved document comes back', async () => {
    const editor = createCampaignBodyEditor([PARAGRAPH]);
    const finishImageUpload = startImageUpload(editor);

    syncAdvancedTextEditorState({
      editor,
      value: serializeAdvancedTextEditorDocument(editor),
      readonly: false,
    });
    await finishImageUpload();

    expect(serializeAdvancedTextEditorDocument(editor)).toContain(
      UPLOADED_IMAGE.url,
    );

    editor.destroy();
  });

  it('should keep the section around an unfinished upload valid', () => {
    const editor = createCampaignBodyEditor([
      {
        type: 'section',
        content: [{ type: 'image', attrs: { src: PLACEHOLDER_URL } }],
      },
    ]);

    const { content } = JSON.parse(serializeAdvancedTextEditorDocument(editor));

    expect(content[0]).toMatchObject({
      type: 'section',
      content: [{ type: 'paragraph' }],
    });

    editor.destroy();
  });

  it.each(['https://cdn.example.com/logo.png', '{{company.logoUrl}}', ''])(
    'should keep an image whose address is "%s"',
    (src) => {
      const editor = createCampaignBodyEditor([
        { type: 'image', attrs: { src } },
      ]);

      const { content } = JSON.parse(
        serializeAdvancedTextEditorDocument(editor),
      );

      expect(content[0]).toMatchObject({ type: 'image', attrs: { src } });

      editor.destroy();
    },
  );
});
