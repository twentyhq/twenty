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
  {
    id: 'teammate-without-first-name',
    name: { firstName: '', lastName: 'Cook' },
    userEmail: 'cook@apple.dev',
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
  it('names the member who wrote the last message by first name', () => {
    expect(getText({ lastMessageSenderWorkspaceMemberId: 'teammate' })).toBe(
      'Tim: Legal is reviewing the terms',
    );
  });

  it('falls back to the full name of a member without a first name', () => {
    expect(
      getText({
        lastMessageSenderWorkspaceMemberId: 'teammate-without-first-name',
      }),
    ).toBe('Cook: Legal is reviewing the terms');
  });

  it('reads the current member as You', () => {
    expect(getText({ lastMessageSenderWorkspaceMemberId: 'me' })).toBe(
      'You: Legal is reviewing the terms',
    );
  });

  it('names the assistant when no member wrote the last message', () => {
    expect(getText({ lastMessageSenderWorkspaceMemberId: null })).toBe(
      'Scout: Legal is reviewing the terms',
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
    ).toBe('Scout: 2. Renewal for <customer-id> is *due*, see [[ in it');
  });

  it('turns mentions left in older previews into names', () => {
    expect(
      getText({
        lastMessageSenderWorkspaceMemberId: null,
        lastMessageText:
          'Ask [[record:agentChatAssistant:agentChatAssistant:Ada]] to contact [[record:company:a1b2c3d4-e5f6-7890-abcd-ef1234567890:A$&B $$ Co]] next',
      }),
    ).toBe('Scout: Ask @Scout to contact A$&B $$ Co next');
  });

  it('drops a reference cut short at the end of a stored preview', () => {
    expect(
      getText({
        lastMessageSenderWorkspaceMemberId: null,
        lastMessageText:
          'Ask [[record:workspaceMember:20202020-0000-4000-8000-000000000001:Jane Austen]] about [[record:company:20202020-0000-4000-8000-0000',
      }),
    ).toBe('Scout: Ask Jane Austen about');
  });
});
