import { mapInboxMessagePartToUIMessagePart } from '@/ai/utils/map-inbox-message-part-to-ui-message-part.util';

describe('mapInboxMessagePartToUIMessagePart', () => {
  it('preserves OpenAI encrypted reasoning metadata', () => {
    const providerMetadata = {
      openai: {
        itemId: 'rs_123',
        reasoningEncryptedContent: 'encrypted-content',
      },
    };

    expect(
      mapInboxMessagePartToUIMessagePart({
        type: 'reasoning',
        reasoningContent: 'reasoning summary',
        orderIndex: 0,
        state: 'done',
        providerMetadata,
      }),
    ).toEqual({
      type: 'reasoning',
      text: 'reasoning summary',
      state: 'done',
      providerMetadata,
    });
  });

  it('keeps only Twenty metadata on text parts', () => {
    const twentyMetadata = { agentTrigger: { type: 'CRON' } };

    expect(
      mapInboxMessagePartToUIMessagePart({
        type: 'text',
        textContent: 'Started by a schedule',
        orderIndex: 0,
        providerMetadata: {
          openai: { itemId: 'msg_123' },
          twenty: twentyMetadata,
        },
      }),
    ).toEqual({
      type: 'text',
      text: 'Started by a schedule',
      providerMetadata: { twenty: twentyMetadata },
    });
  });

  it('maps reasoning stored without content to empty text', () => {
    expect(
      mapInboxMessagePartToUIMessagePart({
        type: 'reasoning',
        reasoningContent: null,
        orderIndex: 0,
        state: 'done',
      }),
    ).toMatchObject({ type: 'reasoning', text: '' });
  });
});
