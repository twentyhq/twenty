import { describe, expect, it } from 'vitest';

import { buildGoogleChatAttachmentUploadFileName } from 'src/logic-functions/utils/build-google-chat-attachment-upload-file-name';

describe('naming a Google Chat attachment for upload', () => {
  it('keeps a name that already carries an extension of its type', () => {
    expect(
      buildGoogleChatAttachmentUploadFileName({
        fileName: 'Photo.JPG',
        extensions: ['jpg', 'jpeg'],
      }),
    ).toBe('Photo.JPG');
  });

  it('adds the extension of the type to any other name', () => {
    expect(
      buildGoogleChatAttachmentUploadFileName({
        fileName: 'invoice.exe',
        extensions: ['pdf'],
      }),
    ).toBe('invoice.exe.pdf');
  });
});
