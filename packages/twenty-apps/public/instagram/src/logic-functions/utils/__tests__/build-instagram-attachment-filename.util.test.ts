import { describe, expect, it } from 'vitest';

import { buildInstagramAttachmentFilename } from 'src/logic-functions/utils/build-instagram-attachment-filename.util';

describe('buildInstagramAttachmentFilename', () => {
  it('keeps the filename Instagram gave the document', () => {
    expect(
      buildInstagramAttachmentFilename({
        type: 'file',
        mimetype: 'application/pdf',
        filename: ' Proposal.pdf ',
      }),
    ).toBe('Proposal.pdf');
  });

  it('names unnamed media after their type and mime type', () => {
    expect(
      buildInstagramAttachmentFilename({ type: 'img', mimetype: 'image/jpeg' }),
    ).toBe('instagram-image.jpg');
    expect(
      buildInstagramAttachmentFilename({
        type: 'audio',
        mimetype: 'audio/ogg; codecs=opus',
      }),
    ).toBe('instagram-audio.ogg');
    expect(
      buildInstagramAttachmentFilename({ type: 'file', mimetype: '' }),
    ).toBe('instagram-file');
  });

  it('shortens a long filename and keeps its extension', () => {
    const filename = buildInstagramAttachmentFilename({
      type: 'file',
      mimetype: 'application/pdf',
      filename: `${'a'.repeat(300)}.pdf`,
    });

    expect(filename).toHaveLength(255);
    expect(filename.endsWith('.pdf')).toBe(true);
  });
});
