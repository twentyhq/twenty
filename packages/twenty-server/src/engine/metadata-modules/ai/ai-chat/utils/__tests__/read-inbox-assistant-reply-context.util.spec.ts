import { type JSONValue } from 'ai';

import { buildInboxAssistantReplyProviderMetadata } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-assistant-reply-provider-metadata.util';
import { readInboxAssistantReplyContext } from 'src/engine/metadata-modules/ai/ai-chat/utils/read-inbox-assistant-reply-context.util';

describe('readInboxAssistantReplyContext', () => {
  it.each([
    {
      isAssistantMentioned: false,
      isDirectAssistantChat: false,
    },
    {
      isAssistantMentioned: true,
      isDirectAssistantChat: false,
    },
    {
      isAssistantMentioned: false,
      isDirectAssistantChat: true,
    },
  ])('reads persisted policy context %j', (context) => {
    expect(
      readInboxAssistantReplyContext([
        {
          type: 'text',
          providerMetadata:
            buildInboxAssistantReplyProviderMetadata(context) ?? null,
        },
      ]),
    ).toEqual(context);
  });

  it.each([
    {
      isStructuredRequestContinuation: false,
      expected: { isAssistantMentioned: false, isDirectAssistantChat: false },
    },
    { isStructuredRequestContinuation: true, expected: undefined },
  ])(
    'reads a context saved with the retired continuation flag $isStructuredRequestContinuation',
    ({ isStructuredRequestContinuation, expected }) => {
      expect(
        readInboxAssistantReplyContext([
          {
            type: 'text',
            providerMetadata: {
              twenty: {
                assistantReplyContext: {
                  isAssistantMentioned: false,
                  isDirectAssistantChat: false,
                  isStructuredRequestContinuation,
                },
              },
            },
          },
        ]),
      ).toEqual(expected);
    },
  );

  it('leaves legacy text without policy provenance unclassified', () => {
    expect(
      readInboxAssistantReplyContext([
        { type: 'text', providerMetadata: null },
      ]),
    ).toBeUndefined();
  });

  const malformedContexts: JSONValue[] = [
    {
      isAssistantMentioned: 'true',
      isDirectAssistantChat: false,
    },
    { isAssistantMentioned: true },
    { isDirectAssistantChat: false },
    {
      isAssistantMentioned: true,
      isDirectAssistantChat: 'false',
    },
  ];

  it.each(malformedContexts)(
    'rejects malformed policy provenance %j',
    (assistantReplyContext) => {
      expect(
        readInboxAssistantReplyContext([
          {
            type: 'text',
            providerMetadata: { twenty: { assistantReplyContext } },
          },
        ]),
      ).toBeUndefined();
    },
  );

  it('does not use tool metadata as the user message request', () => {
    expect(
      readInboxAssistantReplyContext([
        {
          type: 'tool-call',
          providerMetadata:
            buildInboxAssistantReplyProviderMetadata({
              isAssistantMentioned: true,
              isDirectAssistantChat: false,
            }) ?? null,
        },
      ]),
    ).toBeUndefined();
  });
});
