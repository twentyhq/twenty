import { readQueuedToolCallAnswer } from 'src/engine/metadata-modules/ai/ai-tool-call-answer/utils/read-queued-tool-call-answer.util';

describe('readQueuedToolCallAnswer', () => {
  it('reads the answer, the member who gave it and the application they used', () => {
    expect(
      readQueuedToolCallAnswer({
        result: { status: 'queued' },
        queuedAnswer: {
          output: { decision: 'approve' },
          workspaceMemberId: 'member-1',
          applicationId: 'application-1',
        },
      }),
    ).toEqual({
      output: { decision: 'approve' },
      workspaceMemberId: 'member-1',
      applicationId: 'application-1',
    });
  });

  it('reads an answer given without an application', () => {
    expect(
      readQueuedToolCallAnswer({
        queuedAnswer: {
          output: { decision: 'approve' },
          workspaceMemberId: 'member-1',
          applicationId: null,
        },
      }),
    ).toEqual({
      output: { decision: 'approve' },
      workspaceMemberId: 'member-1',
      applicationId: null,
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
        },
      },
    ],
    [
      'an output that is not an object',
      { queuedAnswer: { output: 'approve', workspaceMemberId: 'member-1' } },
    ],
  ])('returns null for %s', (_label, toolOutput) => {
    expect(readQueuedToolCallAnswer(toolOutput)).toBeNull();
  });
});
