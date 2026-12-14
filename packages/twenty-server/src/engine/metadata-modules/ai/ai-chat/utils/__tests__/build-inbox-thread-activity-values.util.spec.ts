import { AGENT_CHAT_THREAD_LAST_MESSAGE_TEXT_MAX_LENGTH } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-thread-last-message-text-max-length.constant';
import { buildInboxThreadActivityValues } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-thread-activity-values.util';

const CURRENT_TIME = '2026-12-07T12:00:00.000Z';

beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date(CURRENT_TIME));
});

afterEach(() => {
  jest.useRealTimers();
});

it('stamps the activity and keeps the trimmed text with its sender', () => {
  expect(
    buildInboxThreadActivityValues({
      text: '  Hello there  ',
      senderWorkspaceMemberId: 'member-id',
    }),
  ).toEqual({
    lastActivityAt: CURRENT_TIME,
    lastMessageText: 'Hello there',
    lastMessageSenderWorkspaceMemberId: 'member-id',
  });
});

it.each([{ text: null }, { text: '   ' }])(
  'stores no text for $text',
  ({ text }) => {
    expect(buildInboxThreadActivityValues({ text })).toEqual({
      lastActivityAt: CURRENT_TIME,
      lastMessageText: null,
      lastMessageSenderWorkspaceMemberId: null,
    });
  },
);

it('cuts long text by characters, never through an emoji', () => {
  const text = '😀'.repeat(AGENT_CHAT_THREAD_LAST_MESSAGE_TEXT_MAX_LENGTH + 5);

  expect(buildInboxThreadActivityValues({ text }).lastMessageText).toBe(
    '😀'.repeat(AGENT_CHAT_THREAD_LAST_MESSAGE_TEXT_MAX_LENGTH),
  );
});
