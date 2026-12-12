import { readQueuedToolCallAnswer } from 'src/engine/metadata-modules/ai/ai-tool-call-answer/utils/read-queued-tool-call-answer.util';

describe('readQueuedToolCallAnswer', () => {
  it('reads the answer, the member who gave it, their application and session', () => {
    expect(
      readQueuedToolCallAnswer({
        result: { status: 'queued' },
        queuedAnswer: {
          output: { decision: 'approve' },
          workspaceMemberId: 'member-1',
          applicationId: 'application-1',
          userSessionVariant: 'playground',
        },
      }),
    ).toEqual({
      output: { decision: 'approve' },
      workspaceMemberId: 'member-1',
      applicationId: 'application-1',
      userSessionVariant: 'playground',
    });
  });

  it('reads an answer given without an application', () => {
    expect(
      readQueuedToolCallAnswer({
        queuedAnswer: {
          output: { decision: 'approve' },
          workspaceMemberId: 'member-1',
          applicationId: null,
          userSessionVariant: 'standard',
        },
      }),
    ).toEqual({
      output: { decision: 'approve' },
      workspaceMemberId: 'member-1',
      applicationId: null,
      userSessionVariant: 'standard',
    });
  });

  it.each([
    ['no output', undefined],
    ['no queued answer', { result: { status: 'queued' } }],
    [
      'no member',
      {
        queuedAnswer: {
          output: { decision: 'approve' },
          workspaceMemberId: '',
          userSessionVariant: 'standard',
        },
      },
    ],
    [
      'an output that is not an object',
      {
        queuedAnswer: {
          output: 'approve',
          workspaceMemberId: 'member-1',
          userSessionVariant: 'standard',
        },
      },
    ],
    [
      'no session',
      {
        queuedAnswer: {
          output: { decision: 'approve' },
          workspaceMemberId: 'member-1',
        },
      },
    ],
    [
      'an unknown session',
      {
        queuedAnswer: {
          output: { decision: 'approve' },
          workspaceMemberId: 'member-1',
          userSessionVariant: 'apiKey',
        },
      },
    ],
    [
      'a session named after an object property',
      {
        queuedAnswer: {
          output: { decision: 'approve' },
          workspaceMemberId: 'member-1',
          userSessionVariant: 'toString',
        },
      },
    ],
  ])('returns null for %s', (_label, toolOutput) => {
    expect(readQueuedToolCallAnswer(toolOutput)).toBeNull();
  });
});
