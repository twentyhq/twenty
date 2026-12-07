import { isAgentChatWebPushEventOutdated } from 'src/engine/metadata-modules/ai/ai-chat/utils/is-agent-chat-web-push-event-outdated.util';

const JANE = 'member-jane';
const JONY = 'member-jony';
const ACTIVITY_AT = '2026-12-08T10:00:00.000Z';
const LATER_ACTIVITY_AT = '2026-12-08T10:00:05.000Z';

const MESSAGE_EVENT = {
  kind: 'MESSAGE' as const,
  lastActivityAt: ACTIVITY_AT,
  questionMessageId: null,
};

const ASSIGNMENT_EVENT = {
  kind: 'ASSIGNMENT' as const,
  assigneeWorkspaceMemberId: JONY,
  assignerWorkspaceMemberId: JANE,
  assignedAt: ACTIVITY_AT,
};

const thread = {
  lastActivityAt: ACTIVITY_AT,
  assigneeId: null,
  pendingQuestionMessageId: null,
};

describe('isAgentChatWebPushEventOutdated', () => {
  it('should keep a message that is still the latest activity', () => {
    expect(
      isAgentChatWebPushEventOutdated({ event: MESSAGE_EVENT, thread }),
    ).toBe(false);
  });

  it('should drop a message once the chat has newer activity', () => {
    expect(
      isAgentChatWebPushEventOutdated({
        event: MESSAGE_EVENT,
        thread: { ...thread, lastActivityAt: LATER_ACTIVITY_AT },
      }),
    ).toBe(true);
  });

  it('should keep a question that is still open after newer activity', () => {
    expect(
      isAgentChatWebPushEventOutdated({
        event: { ...MESSAGE_EVENT, questionMessageId: 'question-1' },
        thread: {
          ...thread,
          lastActivityAt: LATER_ACTIVITY_AT,
          pendingQuestionMessageId: 'question-1',
        },
      }),
    ).toBe(false);
  });

  it('should drop a question that was answered before newer activity', () => {
    expect(
      isAgentChatWebPushEventOutdated({
        event: { ...MESSAGE_EVENT, questionMessageId: 'question-1' },
        thread: { ...thread, lastActivityAt: LATER_ACTIVITY_AT },
      }),
    ).toBe(true);
  });

  it('should keep an assignment while the assignee is unchanged', () => {
    expect(
      isAgentChatWebPushEventOutdated({
        event: ASSIGNMENT_EVENT,
        thread: { ...thread, assigneeId: JONY },
      }),
    ).toBe(false);
  });

  it('should drop an assignment once the chat is assigned to someone else', () => {
    expect(
      isAgentChatWebPushEventOutdated({
        event: ASSIGNMENT_EVENT,
        thread: { ...thread, assigneeId: JANE },
      }),
    ).toBe(true);
  });
});
