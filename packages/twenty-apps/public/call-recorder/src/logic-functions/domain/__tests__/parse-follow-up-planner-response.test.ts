import { describe, expect, it } from 'vitest';

import { parseFollowUpPlannerResponse } from 'src/logic-functions/domain/parse-follow-up-planner-response.util';

const ACTION = {
  owner: 'a1',
  tool: 'send_email',
  arguments: { subject: 'Pricing' },
  summary: 'Send the pricing',
  evidence: '[1:04]',
};

describe('parseFollowUpPlannerResponse', () => {
  it('reads the actions of a JSON answer', () => {
    expect(
      parseFollowUpPlannerResponse({
        success: true,
        result: { response: JSON.stringify({ actions: [ACTION] }) },
      }),
    ).toEqual([ACTION]);
  });

  it('reads an answer wrapped in a code fence', () => {
    expect(
      parseFollowUpPlannerResponse({
        success: true,
        result: {
          response: `\`\`\`json\n${JSON.stringify({ actions: [] })}\n\`\`\``,
        },
      }),
    ).toEqual([]);
  });

  it.each([
    { case: 'the run failed', agentResult: { success: false, result: null } },
    {
      case: 'the answer is not JSON',
      agentResult: { success: true, result: { response: 'Send an email.' } },
    },
    {
      case: 'an action misses a field',
      agentResult: {
        success: true,
        result: {
          response: JSON.stringify({ actions: [{ owner: 'a1', tool: 'x' }] }),
        },
      },
    },
    { case: 'there is no answer', agentResult: { success: true, result: {} } },
  ])('returns undefined when $case', ({ agentResult }) => {
    expect(parseFollowUpPlannerResponse(agentResult)).toBeUndefined();
  });
});
