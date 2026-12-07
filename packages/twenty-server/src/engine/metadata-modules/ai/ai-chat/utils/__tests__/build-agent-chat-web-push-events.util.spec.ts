import { buildAgentChatWebPushEvents } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-agent-chat-web-push-events.util';

const JANE = 'member-jane';
const JONY = 'member-jony';

const thread: Parameters<
  typeof buildAgentChatWebPushEvents
>[0]['properties']['after'] = {
  lastActivityAt: '2026-12-08T10:00:00.000Z',
  pendingQuestionMessageId: 'question-1',
  assigneeId: JONY,
  updatedAt: '2026-12-08T10:00:05.000Z',
};

const build = ({
  updatedFields,
  workspaceMemberId = JANE,
  after = thread,
}: {
  updatedFields: string[];
  workspaceMemberId?: string;
  after?: typeof thread;
}) =>
  buildAgentChatWebPushEvents({
    workspaceMemberId,
    properties: { updatedFields, after },
  });

describe('buildAgentChatWebPushEvents', () => {
  it('should report new activity without a question when the question did not change', () => {
    expect(build({ updatedFields: ['lastActivityAt'] })).toEqual([
      {
        kind: 'MESSAGE',
        lastActivityAt: '2026-12-08T10:00:00.000Z',
        questionMessageId: null,
      },
    ]);
  });

  it('should carry the question that the activity opened', () => {
    expect(
      build({ updatedFields: ['lastActivityAt', 'pendingQuestionMessageId'] }),
    ).toEqual([
      {
        kind: 'MESSAGE',
        lastActivityAt: '2026-12-08T10:00:00.000Z',
        questionMessageId: 'question-1',
      },
    ]);
  });

  it('should report nothing when neither activity nor assignee changed', () => {
    expect(build({ updatedFields: ['title'] })).toEqual([]);
  });

  it('should report an assignment made by another member', () => {
    expect(build({ updatedFields: ['assignee', 'assigneeId'] })).toEqual([
      {
        kind: 'ASSIGNMENT',
        assigneeWorkspaceMemberId: JONY,
        assignerWorkspaceMemberId: JANE,
        assignedAt: '2026-12-08T10:00:05.000Z',
      },
    ]);
  });

  it('should not report a self-assignment', () => {
    expect(
      build({ updatedFields: ['assigneeId'], workspaceMemberId: JONY }),
    ).toEqual([]);
  });

  it('should not report an assignment without a member behind it', () => {
    expect(
      buildAgentChatWebPushEvents({
        properties: { updatedFields: ['assigneeId'], after: thread },
      }),
    ).toEqual([]);
  });

  it('should not report an unassignment', () => {
    expect(
      build({
        updatedFields: ['assigneeId'],
        after: { ...thread, assigneeId: null },
      }),
    ).toEqual([]);
  });
});
