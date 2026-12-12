import { getAgentChatPreviewPlainText } from '@/ai/utils/get-agent-chat-preview-plain-text.util';
import { formatRecordReference } from '@/ai/utils/format-record-reference.util';

describe('getAgentChatPreviewPlainText', () => {
  it('uses the configured assistant label and keeps literal punctuation', () => {
    const displayName = 'Scout [team] *helper* `Marcel` 100%';
    const reference = formatRecordReference({
      objectNameSingular: 'agentChatAssistant',
      recordId: 'agentChatAssistant',
      displayName: 'Marcel',
    });

    expect(
      getAgentChatPreviewPlainText({
        markdown: `Ask ${reference} **today**`,
        assistantDisplayName: displayName,
      }),
    ).toBe(`Ask @${displayName} today`);
  });

  it('keeps historical prose and other structured records unchanged after a rename', () => {
    const markdown =
      '@Marcel asked [[record:company:20202020-a305-41e7-8c72-ba44072a4c58:Marcel]] and [[record:agentChatAssistant:agentChatAssistant:Marcel]]';

    expect(
      getAgentChatPreviewPlainText({ markdown, assistantDisplayName: 'Scout' }),
    ).toBe('@Marcel asked Marcel and @Scout');
  });

  it('keeps record names as written, with their spaces collapsed', () => {
    expect(
      getAgentChatPreviewPlainText({
        markdown:
          'Call [[record:company:20202020-a305-41e7-8c72-ba44072a4c58:Foo  *Bar* [EU] ]] at [[record:company:20202020-0000-4000-8000-000000000002:https://acme.com]]',
        assistantDisplayName: 'Scout',
      }),
    ).toBe('Call Foo *Bar* [EU] at https://acme.com');
  });

  it('keeps an opening bracket pair that starts no reference', () => {
    expect(
      getAgentChatPreviewPlainText({
        markdown: 'Search for [[ in the contract',
        assistantDisplayName: 'Scout',
      }),
    ).toBe('Search for [[ in the contract');
  });

  it('cuts long markdown before parsing it', () => {
    expect(
      getAgentChatPreviewPlainText({
        markdown: '>'.repeat(5_000),
        assistantDisplayName: 'Scout',
      }),
    ).toBe('');
    expect(
      getAgentChatPreviewPlainText({
        markdown: '_a'.repeat(25_000),
        assistantDisplayName: 'Scout',
      }).length,
    ).toBeLessThanOrEqual(1_000);
  });

  it('drops a mention the cut splits', () => {
    expect(
      getAgentChatPreviewPlainText({
        markdown: `${'a'.repeat(990)} [[record:company:20202020-a305-41e7-8c72-ba44072a4c58:Acme]]`,
        assistantDisplayName: 'Scout',
      }),
    ).toBe('a'.repeat(990));
  });

  it('ignores placeholder markers typed in the message', () => {
    expect(
      getAgentChatPreviewPlainText({
        markdown:
          'Pick \uE0001\uE001 then [[record:company:20202020-a305-41e7-8c72-ba44072a4c58:Acme]]',
        assistantDisplayName: 'Scout',
      }),
    ).toBe('Pick 1 then Acme');
  });
});
