import { convertMixedHtmlDocumentBlocksToHtmlSnippets } from 'src/database/commands/upgrade-version-command/2-72/utils/convert-mixed-html-document-blocks-to-html-snippets.util';

const htmlDocument = { type: 'htmlDocument', attrs: { html: '<p>Hi</p>' } };
const paragraph = { type: 'paragraph', content: [{ type: 'text', text: 'A' }] };

const serialize = (...content: unknown[]) =>
  JSON.stringify({ type: 'doc', attrs: { schemaVersion: 1 }, content });

describe('convertMixedHtmlDocumentBlocksToHtmlSnippets', () => {
  it('should leave an HTML mode document unchanged', () => {
    expect(
      convertMixedHtmlDocumentBlocksToHtmlSnippets(serialize(htmlDocument)),
    ).toBeUndefined();
  });

  it('should leave a document without htmlDocument unchanged', () => {
    expect(
      convertMixedHtmlDocumentBlocksToHtmlSnippets(serialize(paragraph)),
    ).toBeUndefined();
  });

  it('should leave a non-document body unchanged', () => {
    expect(
      convertMixedHtmlDocumentBlocksToHtmlSnippets('<p>htmlDocument</p>'),
    ).toBeUndefined();
  });

  it('should convert an htmlDocument next to other blocks', () => {
    expect(
      JSON.parse(
        convertMixedHtmlDocumentBlocksToHtmlSnippets(
          serialize(htmlDocument, paragraph),
        ) ?? '',
      ),
    ).toEqual({
      type: 'doc',
      attrs: { schemaVersion: 1 },
      content: [{ type: 'html', attrs: { html: '<p>Hi</p>' } }, paragraph],
    });
  });

  it('should convert an htmlDocument nested in a section', () => {
    const converted = convertMixedHtmlDocumentBlocksToHtmlSnippets(
      serialize({ type: 'section', attrs: {}, content: [htmlDocument] }),
    );

    expect(JSON.parse(converted ?? '').content[0].content).toEqual([
      { type: 'html', attrs: { html: '<p>Hi</p>' } },
    ]);
  });
});
