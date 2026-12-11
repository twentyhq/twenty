import { sanitizeEmailHtmlPreview } from '@/activities/emails/editor/utils/sanitizeEmailHtmlPreview';

describe('sanitizeEmailHtmlPreview', () => {
  it('should drop a refresh redirect and keep the content type of a whole document', () => {
    const html = sanitizeEmailHtmlPreview(
      '<!DOCTYPE html><html><head><meta http-equiv="refresh" content="0;url=https://example.com"><meta http-equiv="Content-Type" content="text/html; charset=utf-8"></head><body><p>Hello</p></body></html>',
    );

    expect(html).not.toContain('refresh');
    expect(html).toContain('http-equiv="Content-Type"');
    expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
  });

  it('should strip scripts from a fragment', () => {
    expect(sanitizeEmailHtmlPreview('<p>Hi</p><script>alert(1)</script>')).toBe(
      '<p>Hi</p>',
    );
  });
});
