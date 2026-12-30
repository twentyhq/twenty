import { AGENT_TRIGGER_HUMAN_REVIEW_PROMPT } from 'src/engine/metadata-modules/ai/ai-agent-trigger/constants/agent-trigger-human-review-prompt.constant';
import { AGENT_TRIGGER_NO_REVIEWER_PROMPT } from 'src/engine/metadata-modules/ai/ai-agent-trigger/constants/agent-trigger-no-reviewer-prompt.constant';
import { buildAgentTriggerRunInstructions } from 'src/engine/metadata-modules/ai/ai-agent-trigger/utils/build-agent-trigger-run-instructions.util';

const reviewer = {
  type: 'WORKSPACE_MEMBER' as const,
  workspaceMemberId: 'member-id',
};

describe('buildAgentTriggerRunInstructions', () => {
  it('tells an agent without a reviewer that nobody can answer', () => {
    expect(buildAgentTriggerRunInstructions(null)).toBe(
      AGENT_TRIGGER_NO_REVIEWER_PROMPT,
    );
  });

  it('leaves it to the agent when to ask without instructions', () => {
    expect(
      buildAgentTriggerRunInstructions({ reviewer, instructions: '  ' }),
    ).toBe(AGENT_TRIGGER_HUMAN_REVIEW_PROMPT);
  });

  it('ends with the instructions on when to ask', () => {
    expect(
      buildAgentTriggerRunInstructions({
        reviewer,
        instructions: 'Before emailing a customer',
      }),
    ).toBe(
      `${AGENT_TRIGGER_HUMAN_REVIEW_PROMPT} When to ask them:\n\nBefore emailing a customer`,
    );
  });
});
