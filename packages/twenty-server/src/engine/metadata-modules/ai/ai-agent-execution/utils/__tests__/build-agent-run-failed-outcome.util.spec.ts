import { buildAgentRunFailedOutcome } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/build-agent-run-failed-outcome.util';

describe('buildAgentRunFailedOutcome', () => {
  it('fails with the message of an error', () => {
    expect(buildAgentRunFailedOutcome(new Error('Model unavailable'))).toEqual({
      status: 'FAILED',
      error: 'Model unavailable',
    });
  });

  it('fails with anything else thrown as text', () => {
    expect(buildAgentRunFailedOutcome('Out of time')).toEqual({
      status: 'FAILED',
      error: 'Out of time',
    });
  });
});
