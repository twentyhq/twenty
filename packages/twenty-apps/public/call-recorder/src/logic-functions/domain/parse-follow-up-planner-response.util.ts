import { type RunAgentResult } from 'twenty-sdk/logic-function';
import { z } from 'zod';

import { type FollowUpPlannerAction } from 'src/logic-functions/types/follow-up-planner-action.type';
import { asRecord } from 'src/logic-functions/utils/as-record.util';
import { isNonEmptyString } from 'src/logic-functions/utils/is-non-empty-string.util';

const CODE_FENCE_PATTERN = /^```(?:json)?\s*([\s\S]*?)\s*```$/;

const followUpPlannerResponseSchema = z.object({
  actions: z.array(
    z.object({
      owner: z.string(),
      tool: z.string(),
      arguments: z.record(z.string(), z.unknown()),
      summary: z.string(),
      evidence: z.string().optional(),
    }),
  ),
});

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

export const parseFollowUpPlannerResponse = (
  agentResult: Pick<RunAgentResult, 'success' | 'result'>,
): FollowUpPlannerAction[] | undefined => {
  if (!agentResult.success) {
    return undefined;
  }

  const response = asRecord(agentResult.result)?.response;

  if (!isNonEmptyString(response)) {
    return undefined;
  }

  const trimmedResponse = response.trim();
  const json = CODE_FENCE_PATTERN.exec(trimmedResponse)?.[1] ?? trimmedResponse;
  const parsedResponse = followUpPlannerResponseSchema.safeParse(
    parseJson(json),
  );

  return parsedResponse.success ? parsedResponse.data.actions : undefined;
};
