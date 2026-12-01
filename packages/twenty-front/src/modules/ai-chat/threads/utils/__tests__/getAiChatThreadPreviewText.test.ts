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
  it('names the member who wrote the last message', () => {
    expect(getText({ lastMessageSenderWorkspaceMemberId: 'teammate' })).toBe(
      'Tim Apple: Legal is reviewing the terms',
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

  it('reads chat references and markdown as plain text', () => {
    expect(
      getText({
        lastMessageSenderWorkspaceMemberId: null,
        lastMessageText:
          '## Ready\n- Linked to [[record:company:20202020-a305-41e7-8c72-ba44072a4c58:Airbnb]] **today**',
      }),
    ).toBe('Ready Linked to Airbnb today');
  });

  it('keeps replacement patterns in a reference name as written', () => {
    expect(
      getText({
        lastMessageSenderWorkspaceMemberId: null,
        lastMessageText:
          'Contact [[record:company:a1b2c3d4-e5f6-7890-abcd-ef1234567890:A$&B $$ Co]] next',
      }),
    ).toBe('Contact A$&B $$ Co next');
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
