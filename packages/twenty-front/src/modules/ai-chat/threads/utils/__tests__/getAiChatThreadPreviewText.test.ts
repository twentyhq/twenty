import { getAiChatThreadPreviewText } from '@/ai-chat/threads/utils/getAiChatThreadPreviewText';

const MEMBERS = [
  {
    id: 'me',
    name: { firstName: 'Jane', lastName: 'Doe' },
    userEmail: 'jane@apple.dev',
  },
  {
    id: 'teammate',
    name: { firstName: 'Tim', lastName: 'Apple' },
    userEmail: 'tim@apple.dev',
  },
];

const getText = ({
  lastMessageSenderWorkspaceMemberId,
  lastMessageText = 'Legal is   reviewing\nthe terms',
}: {
  lastMessageSenderWorkspaceMemberId: string | null;
  lastMessageText?: string;
}) =>
  getAiChatThreadPreviewText({
    thread: { lastMessageText, lastMessageSenderWorkspaceMemberId },
    workspaceMembers: MEMBERS,
    currentWorkspaceMemberId: 'me',
    assistantDisplayName: 'Scout',
  });

describe('getAiChatThreadPreviewText', () => {
  it('prefixes the message with the sender’s first name', () => {
    expect(getText({ lastMessageSenderWorkspaceMemberId: 'teammate' })).toBe(
      'Tim: Legal is reviewing the terms',
    );
  });

  it('keeps the message when the sender has left the workspace', () => {
    expect(getText({ lastMessageSenderWorkspaceMemberId: 'former' })).toBe(
      'Former member: Legal is reviewing the terms',
    );
  });

  it('reads the current member as You', () => {
    expect(getText({ lastMessageSenderWorkspaceMemberId: 'me' })).toBe(
      'You: Legal is reviewing the terms',
    );
  });

  it('shows an agent reply as plain text', () => {
    expect(getText({ lastMessageSenderWorkspaceMemberId: null })).toBe(
      'Legal is reviewing the terms',
    );
  });

  it('shows nothing without text', () => {
    expect(
      getText({
        lastMessageSenderWorkspaceMemberId: 'teammate',
        lastMessageText: '  ',
      }),
    ).toBeNull();
  });

  it('shows the stored text as is', () => {
    expect(
      getText({
        lastMessageSenderWorkspaceMemberId: null,
        lastMessageText: '2. Renewal for <customer-id> is *due*, see [[ in it',
      }),
    ).toBe('2. Renewal for <customer-id> is *due*, see [[ in it');
  });

  it('turns mentions left in older previews into names', () => {
    expect(
      getText({
        lastMessageSenderWorkspaceMemberId: null,
        lastMessageText:
          'Ask [[record:agentChatAssistant:agentChatAssistant:Ada]] to contact [[record:company:a1b2c3d4-e5f6-7890-abcd-ef1234567890:A$&B $$ Co]] next',
      }),
    ).toBe('Ask @Scout to contact A$&B $$ Co next');
  });

  it('drops a reference cut short at the end of a stored preview', () => {
    expect(
      getText({
        lastMessageSenderWorkspaceMemberId: null,
        lastMessageText:
          'Ask [[record:workspaceMember:20202020-0000-4000-8000-000000000001:Jane Austen]] about [[record:company:20202020-0000-4000-8000-0000',
      }),
    ).toBe('Ask Jane Austen about');
  });
});
