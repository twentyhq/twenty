import { describe, expect, it } from 'vitest';

import { parseCallRecordingSummaryAgentResponse } from 'src/logic-functions/domain/utils/parseCallRecordingSummaryAgentResponse';

const AGENT_RUN_IDENTIFIERS = { threadId: 'thread-id', runId: 'run-id' };

describe('parseCallRecordingSummaryAgentResponse', () => {
  it('returns the trimmed response markdown on success', () => {
    expect(
      parseCallRecordingSummaryAgentResponse({
        ...AGENT_RUN_IDENTIFIERS,
        status: 'COMPLETED',
        success: true,
        error: null,
        result: { response: '  ## Overview\nGreat call.  ' },
      }),
    ).toEqual({ outcome: 'summarized', markdown: '## Overview\nGreat call.' });
  });

  it('returns undefined when the run failed', () => {
    expect(
      parseCallRecordingSummaryAgentResponse({
        ...AGENT_RUN_IDENTIFIERS,
        status: 'FAILED',
        success: false,
        error: 'no more available credits',
        result: null,
      }),
    ).toBeUndefined();
  });

  it('returns undefined when the response is empty or missing', () => {
    expect(
      parseCallRecordingSummaryAgentResponse({
        ...AGENT_RUN_IDENTIFIERS,
        status: 'COMPLETED',
        success: true,
        error: null,
        result: { response: '   ' },
      }),
    ).toBeUndefined();
    expect(
      parseCallRecordingSummaryAgentResponse({
        ...AGENT_RUN_IDENTIFIERS,
        status: 'COMPLETED',
        success: true,
        error: null,
        result: {},
      }),
    ).toBeUndefined();
  });

  it('extracts a grounded reason when the transcript cannot be summarized', () => {
    expect(
      parseCallRecordingSummaryAgentResponse({
        ...AGENT_RUN_IDENTIFIERS,
        status: 'COMPLETED',
        success: true,
        error: null,
        result: {
          response:
            'SUMMARY_UNAVAILABLE: The transcript contains only greetings and audio checks.',
        },
      }),
    ).toEqual({
      outcome: 'not-summarizable',
      reason: 'The transcript contains only greetings and audio checks.',
    });
  });

  it('rejects an unavailable marker without a reason', () => {
    expect(
      parseCallRecordingSummaryAgentResponse({
        ...AGENT_RUN_IDENTIFIERS,
        status: 'COMPLETED',
        success: true,
        error: null,
        result: { response: 'SUMMARY_UNAVAILABLE:' },
      }),
    ).toBeUndefined();
  });
});
