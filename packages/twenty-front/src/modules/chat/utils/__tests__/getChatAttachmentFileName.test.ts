import { getChatAttachmentFileName } from '@/chat/utils/getChatAttachmentFileName';

describe('getChatAttachmentFileName', () => {
  it('appends the extension when the label lacks it', () => {
    expect(
      getChatAttachmentFileName({ label: 'brief', extension: '.pdf' }),
    ).toBe('brief.pdf');
  });

  it('keeps the label when it already ends with the extension in another case', () => {
    expect(
      getChatAttachmentFileName({ label: 'IMG_1234.JPG', extension: '.JPG' }),
    ).toBe('IMG_1234.JPG');
    expect(
      getChatAttachmentFileName({ label: 'IMG_1234.jpg', extension: '.JPG' }),
    ).toBe('IMG_1234.jpg');
  });
});
