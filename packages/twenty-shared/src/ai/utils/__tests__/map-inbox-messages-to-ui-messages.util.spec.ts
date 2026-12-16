import { mapInboxMessagesToUIMessages } from '@/ai/utils/map-inbox-messages-to-ui-messages.util';

const message = {
  id: 'message-id',
  threadId: 'thread-id',
  turnId: 'turn-id',
  role: 'assistant',
  status: 'sent',
  createdAt: '2026-11-06T10:00:00.000Z',
  parts: [{ type: 'text', orderIndex: 0, textContent: 'Ada wrote this.' }],
};

describe('mapInboxMessagesToUIMessages author provenance', () => {
  it('carries server classification without rewriting historical prose', () => {
    const [mapped] = mapInboxMessagesToUIMessages([
      { ...message, agentId: null, isBuiltInAssistant: true },
    ]);

    expect(mapped?.metadata).toMatchObject({
      turnId: 'turn-id',
      agentId: null,
      isBuiltInAssistant: true,
    });
    expect(mapped?.parts).toEqual([{ type: 'text', text: 'Ada wrote this.' }]);
  });

  it('preserves application, human and named-agent provenance', () => {
    const [mapped] = mapInboxMessagesToUIMessages([
      {
        ...message,
        agentId: 'custom-agent-id',
        senderApplicationId: 'application-id',
        senderWorkspaceMemberId: 'member-id',
        isBuiltInAssistant: false,
      },
    ]);

    expect(mapped?.metadata).toMatchObject({
      agentId: 'custom-agent-id',
      senderApplicationId: 'application-id',
      senderWorkspaceMemberId: 'member-id',
      isBuiltInAssistant: false,
    });
  });

  it('flags a member answer to a form or question', () => {
    const answerPart = {
      type: 'text',
      orderIndex: 0,
      textContent: 'Which board?: Management Board',
    };
    const [answer, regularMessage] = mapInboxMessagesToUIMessages([
      {
        ...message,
        role: 'user',
        parts: [
          {
            ...answerPart,
            providerMetadata: {
              twenty: {
                assistantReplyContext: {
                  isStructuredRequestContinuation: true,
                },
              },
            },
          },
        ],
      },
      { ...message, role: 'user', parts: [answerPart] },
    ]);

    expect(answer?.metadata?.isStructuredRequestAnswer).toBe(true);
    expect(regularMessage?.metadata?.isStructuredRequestAnswer).toBeUndefined();
  });
});
