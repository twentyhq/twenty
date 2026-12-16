import { buildHtmlModeEmailDocument } from '../build-html-mode-email-document';
import { EMPTY_EMAIL_DOCUMENT } from '../empty-email-document';
import { getEmailDocumentMode } from '../get-email-document-mode';

describe('getEmailDocumentMode', () => {
  it('should read an HTML mode document', () => {
    expect(
      getEmailDocumentMode(buildHtmlModeEmailDocument('<p>Hi</p>')),
    ).toEqual({ type: 'html', html: '<p>Hi</p>' });
  });

  it('should read a rich document', () => {
    expect(getEmailDocumentMode(EMPTY_EMAIL_DOCUMENT)).toEqual({
      type: 'rich',
    });
  });

  it('should read an empty document as rich', () => {
    expect(getEmailDocumentMode({})).toEqual({ type: 'rich' });
  });

  it('should read an HTML document followed by other blocks as rich', () => {
    expect(
      getEmailDocumentMode({
        content: [
          { type: 'htmlDocument', attrs: { html: '<p>Hi</p>' } },
          { type: 'paragraph' },
        ],
      }),
    ).toEqual({ type: 'rich' });
  });
});
