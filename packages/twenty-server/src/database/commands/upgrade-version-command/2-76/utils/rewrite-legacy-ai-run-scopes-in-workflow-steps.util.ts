import { isDeepStrictEqual } from 'node:util';

import { isObject } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { workflowAiAgentInlineConfigSchema } from 'twenty-shared/workflow';

import { type StoredWorkflowStep } from 'src/database/commands/upgrade-version-command/2-56/utils/step-agent-inline-config.type';

// a scope that does not parse is left as is, so the step keeps failing validation as it did before
export const rewriteLegacyAiRunScopesInWorkflowSteps = (
  steps: StoredWorkflowStep[],
): { steps: StoredWorkflowStep[]; hasChanged: boolean } => {
  let hasChanged = false;

  const rewrittenSteps = steps.map((step) => {
    const input = step.settings?.input;
    const scope = input?.scope;

    if (step.type !== 'AI_AGENT' || !isDefined(input) || !isObject(scope)) {
      return step;
    }

    // parsing turns a legacy scope into the current shape and leaves a current one as it is
    const parsedScope =
      workflowAiAgentInlineConfigSchema.shape.scope.safeParse(scope);

    if (
      !parsedScope.success ||
      !isDefined(parsedScope.data) ||
      isDeepStrictEqual(parsedScope.data, scope)
    ) {
      return step;
    }

    hasChanged = true;

    return {
      ...step,
      settings: {
        ...step.settings,
        input: { ...input, scope: parsedScope.data },
      },
    };
  });

  return { steps: rewrittenSteps, hasChanged };
};
