import { formatRecordReference } from '@/ai/utils/format-record-reference.util';
import { parseInboxAssistantReferenceBody } from '@/ai/utils/parse-inbox-assistant-reference-body.util';

describe('parseInboxAssistantReferenceBody', () => {
  it('reads the shared formatter output without losing label characters', () => {
    const displayName = 'Nova: [team] 50% %3A \\ *helper* Équipe 🤖';
    const reference = formatRecordReference({
      objectNameSingular: 'agentChatAssistant',
      recordId: 'agentChatAssistant',
      displayName,
    });

    expect(parseInboxAssistantReferenceBody(reference.slice(2, -2))).toEqual({
      kind: 'record',
      objectNameSingular: 'agentChatAssistant',
      recordId: 'agentChatAssistant',
      displayName,
    });
  });

  it.each([
    'record:agentChatAssistant:agentChatAssistant:Marcel\r',
    'record:agentChatAssistant:agentChatAssistant:Ad\ra',
    'record:agentChatAssistant:agentChatAssistant:Marcel\n',
    'record:agentChatAssistant:agentChatAssistant:Marcel]',
    'record:agentChatAssistant:agentChatAssistant:Marcel[team',
    'record:agentChatAssistant:agentChatAssistant:[[team]]',
  ])('rejects malformed reference bodies: %j', (body) => {
    expect(parseInboxAssistantReferenceBody(body)).toBeUndefined();
  });

  it.each([
    'agentChatAssistant:agentChatAssistant:Marcel',
    'record:workspaceMember:agentChatAssistant:Marcel',
    'record:agentChatAssistant:11111111-1111-1111-1111-111111111111:Marcel',
  ])(
    'ignores bodies that do not use the exact canonical assistant identity: %s',
    (body) => {
      expect(parseInboxAssistantReferenceBody(body)).toBeUndefined();
    },
  );
});
