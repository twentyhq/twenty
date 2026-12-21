import { getInboxPreviewPlainText } from '@/ai/utils/get-inbox-preview-plain-text.util';
import { formatRecordReference } from '@/ai/utils/format-record-reference.util';

describe('getInboxPreviewPlainText', () => {
  const member =
    '[[record:workspaceMember:20202020-0000-4000-8000-000000000001:Etienne Jouan]]';
  const company =
    '[[record:company:20202020-a305-41e7-8c72-ba44072a4c58:Acme]]';

  it.each([
    { markdown: `${member}Test`, expected: 'Etienne Jouan Test' },
    { markdown: `${company}**Équipe**`, expected: 'Acme Équipe' },
    { markdown: `${member}${company}!`, expected: 'Etienne Jouan Acme!' },
  ])('spaces mentions in "$expected"', ({ markdown, expected }) => {
    expect(
      getInboxPreviewPlainText({ markdown, assistantDisplayName: 'Scout' }),
    ).toBe(expected);
  });

  it('uses the configured assistant label and keeps literal punctuation', () => {
    const displayName = 'Scout [team] *helper* `Marcel` 100%';
    const reference = formatRecordReference({
      objectNameSingular: 'agentChatAssistant',
      recordId: 'agentChatAssistant',
      displayName: 'Marcel',
    });

    expect(
      getInboxPreviewPlainText({
        markdown: `Ask ${reference} **today**`,
        assistantDisplayName: displayName,
      }),
    ).toBe(`Ask @${displayName} today`);
  });

  it('keeps historical prose and other structured records unchanged after a rename', () => {
    const markdown =
      '@Marcel asked [[record:company:20202020-a305-41e7-8c72-ba44072a4c58:Marcel]] and [[record:agentChatAssistant:agentChatAssistant:Marcel]]';

    expect(
      getInboxPreviewPlainText({ markdown, assistantDisplayName: 'Scout' }),
    ).toBe('@Marcel asked Marcel and @Scout');
  });

  it('keeps record names as written, with their spaces collapsed', () => {
    expect(
      getInboxPreviewPlainText({
        markdown:
          'Call [[record:company:20202020-a305-41e7-8c72-ba44072a4c58:Foo  *Bar* [EU] ]] at [[record:company:20202020-0000-4000-8000-000000000002:https://acme.com]]',
        assistantDisplayName: 'Scout',
      }),
    ).toBe('Call Foo *Bar* [EU] at https://acme.com');
  });

  it('keeps an opening bracket pair that starts no reference', () => {
    expect(
      getInboxPreviewPlainText({
        markdown: 'Search for [[ in the contract',
        assistantDisplayName: 'Scout',
      }),
    ).toBe('Search for [[ in the contract');
  });

  it('cuts long markdown before parsing it', () => {
    expect(
      getInboxPreviewPlainText({
        markdown: '>'.repeat(5_000),
        assistantDisplayName: 'Scout',
      }),
    ).toBe('');
    expect(
      getInboxPreviewPlainText({
        markdown: '_a'.repeat(25_000),
        assistantDisplayName: 'Scout',
      }).length,
    ).toBeLessThanOrEqual(1_000);
  });

  it('drops a mention the cut splits', () => {
    expect(
      getInboxPreviewPlainText({
        markdown: `${'a'.repeat(990)} [[record:company:20202020-a305-41e7-8c72-ba44072a4c58:Acme]]`,
        assistantDisplayName: 'Scout',
      }),
    ).toBe('a'.repeat(990));
  });

  it('ignores placeholder markers typed in the message', () => {
    expect(
      getInboxPreviewPlainText({
        markdown:
          'Pick \uE0001\uE001 then [[record:company:20202020-a305-41e7-8c72-ba44072a4c58:Acme]]',
        assistantDisplayName: 'Scout',
      }),
    ).toBe('Pick 1 then Acme');
  });
});
