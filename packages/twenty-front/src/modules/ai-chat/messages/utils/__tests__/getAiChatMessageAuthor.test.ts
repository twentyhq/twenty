import { getAiChatMessageAuthor } from '@/ai-chat/messages/utils/getAiChatMessageAuthor';

const JULIA = {
  id: 'julia-id',
  name: { firstName: 'Julia', lastName: 'Martin' },
  userEmail: 'julia@example.com',
};

const AUTHOR_CONTEXT = {
  workspaceMembers: [JULIA],
  assistantDisplayName: 'Marcel',
  currentWorkspace: null,
};

describe('getAiChatMessageAuthor', () => {
  it('names a member by their name', () => {
    expect(
      getAiChatMessageAuthor({
        message: {
          id: 'message-id',
          role: 'user',
          metadata: { senderWorkspaceMemberId: JULIA.id },
        },
        authorLookup: AUTHOR_CONTEXT,
      }),
    ).toEqual({
      type: 'member',
      senderWorkspaceMemberId: JULIA.id,
      sender: JULIA,
      name: 'Julia Martin',
      isNameResolved: true,
    });
  });

  it('labels a member who left the workspace', () => {
    expect(
      getAiChatMessageAuthor({
        message: {
          id: 'message-id',
          role: 'user',
          metadata: { senderWorkspaceMemberId: 'former-member-id' },
        },
        authorLookup: AUTHOR_CONTEXT,
      }),
    ).toMatchObject({ name: 'Former member', isNameResolved: false });
  });

  it('names the built-in assistant with its profile name', () => {
    expect(
      getAiChatMessageAuthor({
        message: {
          id: 'message-id',
          role: 'assistant',
          metadata: { isBuiltInAssistant: true, agentId: 'agent-id' },
        },
        authorLookup: AUTHOR_CONTEXT,
      }),
    ).toEqual({
      type: 'builtInAssistant',
      name: 'Marcel',
      isNameResolved: true,
    });
  });

  it('names an agent once its name is known', () => {
    const message = {
      id: 'message-id',
      role: 'assistant' as const,
      metadata: { agentId: 'agent-id' },
    };

    expect(
      getAiChatMessageAuthor({ message, authorLookup: AUTHOR_CONTEXT }),
    ).toEqual({
      type: 'agent',
      agentId: 'agent-id',
      name: 'Agent',
      isNameResolved: false,
    });
    expect(
      getAiChatMessageAuthor({
        message,
        authorLookup: AUTHOR_CONTEXT,
        agentName: 'Sales agent',
      }),
    ).toMatchObject({ name: 'Sales agent', isNameResolved: true });
  });

  it('names an application sender', () => {
    expect(
      getAiChatMessageAuthor({
        message: {
          id: 'message-id',
          role: 'assistant',
          metadata: { senderApplicationId: 'application-id' },
        },
        authorLookup: AUTHOR_CONTEXT,
      }),
    ).toEqual({
      type: 'application',
      applicationId: 'application-id',
      name: 'Application',
      isNameResolved: true,
    });
  });

  it('falls back to a neutral label without a known sender', () => {
    expect(
      getAiChatMessageAuthor({
        message: { id: 'message-id', role: 'assistant' },
        authorLookup: AUTHOR_CONTEXT,
      }).name,
    ).toBe('Assistant');
    expect(
      getAiChatMessageAuthor({
        message: { id: 'message-id', role: 'user' },
        authorLookup: AUTHOR_CONTEXT,
      }).name,
    ).toBe('Unknown sender');
  });
});
