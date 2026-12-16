import { describe, expect, it } from 'vitest';

import { buildTelegramAttachmentFilename } from 'src/logic-functions/utils/build-telegram-attachment-filename.util';

describe('buildTelegramAttachmentFilename', () => {
  it('keeps the filename Telegram gave the document', () => {
    expect(
      buildTelegramAttachmentFilename({
        type: 'file',
        mimetype: 'application/pdf',
        filename: ' Proposal.pdf ',
      }),
    ).toBe('Proposal.pdf');
  });

  it('names unnamed media after their type and mime type', () => {
    expect(
      buildTelegramAttachmentFilename({ type: 'img', mimetype: 'image/jpeg' }),
    ).toBe('telegram-image.jpg');
    expect(
      buildTelegramAttachmentFilename({
        type: 'audio',
        mimetype: 'audio/ogg; codecs=opus',
      }),
    ).toBe('telegram-audio.ogg');
    expect(
      buildTelegramAttachmentFilename({ type: 'file', mimetype: '' }),
    ).toBe('telegram-file');
  });

  it('shortens a long filename and keeps its extension', () => {
    const filename = buildTelegramAttachmentFilename({
      type: 'file',
      mimetype: 'application/pdf',
      filename: `${'a'.repeat(300)}.pdf`,
    });

    expect(filename).toHaveLength(255);
    expect(filename.endsWith('.pdf')).toBe(true);
  });
});
