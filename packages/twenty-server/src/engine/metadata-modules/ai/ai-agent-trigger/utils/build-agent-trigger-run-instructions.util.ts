import { isNonEmptyString } from '@sniptt/guards';
import { type AgentHumanReview } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { AGENT_TRIGGER_HUMAN_REVIEW_PROMPT } from 'src/engine/metadata-modules/ai/ai-agent-trigger/constants/agent-trigger-human-review-prompt.constant';
import { AGENT_TRIGGER_NO_REVIEWER_PROMPT } from 'src/engine/metadata-modules/ai/ai-agent-trigger/constants/agent-trigger-no-reviewer-prompt.constant';

export const buildAgentTriggerRunInstructions = (
  humanReview: AgentHumanReview | null,
): string => {
  if (!isDefined(humanReview)) {
    return AGENT_TRIGGER_NO_REVIEWER_PROMPT;
  }

  const reviewInstructions = humanReview.instructions?.trim();

  return isNonEmptyString(reviewInstructions)
    ? `${AGENT_TRIGGER_HUMAN_REVIEW_PROMPT} When to ask them:\n\n${reviewInstructions}`
    : AGENT_TRIGGER_HUMAN_REVIEW_PROMPT;
};
