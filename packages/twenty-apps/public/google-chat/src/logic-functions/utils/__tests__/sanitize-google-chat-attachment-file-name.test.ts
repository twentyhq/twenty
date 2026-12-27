import { describe, expect, it } from 'vitest';

import { sanitizeGoogleChatAttachmentFileName } from 'src/logic-functions/utils/sanitize-google-chat-attachment-file-name';

describe('sanitizing the name of a Google Chat attachment', () => {
  it('keeps an ordinary file name', () => {
    expect(sanitizeGoogleChatAttachmentFileName('Q3 quote (v2).pdf')).toBe(
      'Q3 quote (v2).pdf',
    );
  });

  it('removes path separators, markup and control characters', () => {
    expect(
      sanitizeGoogleChatAttachmentFileName('../../etc/pass\u0000wd\n`<b>`'),
    ).toBe('.._.._etc_passwd__b__');
  });

  it('shortens a long name', () => {
    expect(sanitizeGoogleChatAttachmentFileName('a'.repeat(500))).toHaveLength(
      120,
    );
  });

  it('falls back to a fixed name when nothing usable is left', () => {
    expect(sanitizeGoogleChatAttachmentFileName(undefined)).toBe('file');
    expect(sanitizeGoogleChatAttachmentFileName(' ../.. ')).toBe('file');
  });
});
