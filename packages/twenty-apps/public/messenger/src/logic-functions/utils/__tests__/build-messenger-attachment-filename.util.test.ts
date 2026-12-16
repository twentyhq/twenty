import { describe, expect, it } from 'vitest';

import { buildMessengerAttachmentFilename } from 'src/logic-functions/utils/build-messenger-attachment-filename.util';

describe('buildMessengerAttachmentFilename', () => {
  it('keeps the filename Messenger gave the document', () => {
    expect(
      buildMessengerAttachmentFilename({
        type: 'file',
        mimetype: 'application/pdf',
        filename: ' Proposal.pdf ',
      }),
    ).toBe('Proposal.pdf');
  });

  it('names unnamed media after their type and mime type', () => {
    expect(
      buildMessengerAttachmentFilename({ type: 'img', mimetype: 'image/jpeg' }),
    ).toBe('messenger-image.jpg');
    expect(
      buildMessengerAttachmentFilename({
        type: 'audio',
        mimetype: 'audio/ogg; codecs=opus',
      }),
    ).toBe('messenger-audio.ogg');
    expect(
      buildMessengerAttachmentFilename({ type: 'file', mimetype: '' }),
    ).toBe('messenger-file');
  });

  it('shortens a long filename and keeps its extension', () => {
    const filename = buildMessengerAttachmentFilename({
      type: 'file',
      mimetype: 'application/pdf',
      filename: `${'a'.repeat(300)}.pdf`,
    });

    expect(filename).toHaveLength(255);
    expect(filename.endsWith('.pdf')).toBe(true);
  });
});
