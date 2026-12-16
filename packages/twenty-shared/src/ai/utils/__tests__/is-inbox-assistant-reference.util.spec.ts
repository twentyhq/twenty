import { isInboxAssistantReference } from '@/ai/utils/is-inbox-assistant-reference.util';

describe('isInboxAssistantReference', () => {
  it('recognizes only a record segment with the canonical assistant identity', () => {
    expect(
      isInboxAssistantReference({
        kind: 'record',
        objectNameSingular: 'agentChatAssistant',
        recordId: 'agentChatAssistant',
      }),
    ).toBe(true);
    expect(
      isInboxAssistantReference({
        kind: 'object',
        objectNameSingular: 'agentChatAssistant',
        recordId: 'agentChatAssistant',
      }),
    ).toBe(false);
    expect(
      isInboxAssistantReference({
        kind: 'record',
        objectNameSingular: 'workspaceMember',
        recordId: 'agentChatAssistant',
      }),
    ).toBe(false);
  });
});
