import { EMAIL_DOCUMENT_SCHEMA_VERSION } from 'twenty-shared/utils';

import { buildEmailBodyInputSchema } from 'src/engine/core-modules/email/utils/build-email-body-input-schema.util';

const messageBodySchema = buildEmailBodyInputSchema('message');

const parseMarkdown = (markdown: string) =>
  messageBodySchema.parse({ blocks: [{ type: 'text', markdown }] });

const readIssues = (input: unknown) => {
  const result = messageBodySchema.safeParse(input);

  return result.success
    ? []
    : result.error.issues.map(({ message }) => message);
};

describe('buildEmailBodyInputSchema', () => {
  it('turns Markdown paragraphs and line breaks into an email document', () => {
    expect(
      parseMarkdown('Hi **Ada**,\n\nThanks for the call.\nBest,\nJane'),
    ).toEqual({
      type: 'doc',
      attrs: { schemaVersion: EMAIL_DOCUMENT_SCHEMA_VERSION },
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Hi ' },
            { type: 'text', text: 'Ada', marks: [{ type: 'bold' }] },
            { type: 'text', text: ',' },
          ],
        },
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Thanks for the call.' },
            { type: 'hardBreak' },
            { type: 'text', text: 'Best,' },
            { type: 'hardBreak' },
            { type: 'text', text: 'Jane' },
          ],
        },
      ],
    });
  });

  it('caps headings at the third level an email supports', () => {
    expect(parseMarkdown('##### Agenda').content).toEqual([
      {
        type: 'heading',
        attrs: { level: 3 },
        content: [{ type: 'text', text: 'Agenda' }],
      },
    ]);
  });

  it('keeps the text of inline code without a code mark', () => {
    expect(parseMarkdown('Run `yarn start` now').content).toEqual([
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'Run ' },
          { type: 'text', text: 'yarn start' },
          { type: 'text', text: ' now' },
        ],
      },
    ]);
  });

  it('turns Markdown tables and checklists into email tables and checklists', () => {
    const [table, taskList] =
      parseMarkdown(
        '| Plan | Seats |\n| --- | --- |\n| Pro | 12 |\n\n- [x] Kickoff\n- [ ] Import',
      ).content ?? [];

    expect(table).toMatchObject({
      type: 'table',
      content: [
        {
          type: 'tableRow',
          content: [{ type: 'tableHeader' }, { type: 'tableHeader' }],
        },
        {
          type: 'tableRow',
          content: [{ type: 'tableCell' }, { type: 'tableCell' }],
        },
      ],
    });
    expect(taskList).toMatchObject({
      type: 'taskList',
      content: [
        { type: 'taskItem', attrs: { checked: true } },
        { type: 'taskItem', attrs: { checked: false } },
      ],
    });
  });

  it('places image blocks between text blocks', () => {
    const { content } = messageBodySchema.parse({
      blocks: [
        { type: 'text', markdown: 'Our new office:' },
        { type: 'image', src: 'https://example.com/office.png', alt: 'Office' },
      ],
    });

    expect(content?.[1]).toEqual({
      type: 'image',
      attrs: { src: 'https://example.com/office.png', alt: 'Office' },
    });
  });

  it('rejects HTML tags written inside Markdown', () => {
    expect(
      readIssues({ blocks: [{ type: 'text', markdown: 'Hi <b>Ada</b>' }] }),
    ).toEqual([
      'An email cannot hold HTML tags: write formatting as Markdown, such as **bold** or [a link](https://example.com).',
    ]);
  });

  it('accepts a <br> line break inside Markdown', () => {
    expect(
      readIssues({ blocks: [{ type: 'text', markdown: 'Hi<br>Ada' }] }),
    ).toEqual([]);
  });

  it.each([
    [
      'a code block',
      { blocks: [{ type: 'text', markdown: '```\nconst a = 1;\n```' }] },
    ],
    [
      'a horizontal rule',
      { blocks: [{ type: 'text', markdown: 'A\n\n---\n\nB' }] },
    ],
    ['a TipTap document', { type: 'doc', content: [] }],
    ['an html block', { blocks: [{ type: 'html', html: '<p>Hi</p>' }] }],
  ])('rejects %s', (_name, input) => {
    expect(readIssues(input)).not.toEqual([]);
  });
});
