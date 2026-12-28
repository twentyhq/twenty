import { type AskQuestionToolInput } from 'twenty-shared/ai';

import {
  askQuestionInputSchema,
  buildAskQuestionPendingOutput,
} from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/ask-question.pausing-tool';

const SEVERAL_QUESTIONS_GUIDANCE =
  'To ask several questions, call it once per question in the same step: the user goes ' +
  'through them one by one and the conversation continues once all are answered.';

const STANDARD_DESCRIPTION =
  'Pause for a required decision or when an unresolved choice changes the scope or outcome. ' +
  'First finish any authorized work independent of the choice. Present the concrete options ' +
  'and their consequences before asking. Skip questions about facts you can look up or ' +
  'trivial choices with an obvious default. Use propose_tool_call for action approvals. The ' +
  `user can always type a free-form answer instead of picking an option. ${SEVERAL_QUESTIONS_GUIDANCE}`;

const WORKSPACE_SETUP_DESCRIPTION =
  'Ask the user a multiple-choice question when a decision is theirs to make. The ' +
  'conversation pauses until the user answers, then continues with their choice in mind. ' +
  'Do NOT use it for information you could look up with another tool. The user can always ' +
  `type a free-form answer instead of picking an option. ${SEVERAL_QUESTIONS_GUIDANCE}`;

const buildAskQuestionTool = (description: string) => ({
  description,
  inputSchema: askQuestionInputSchema,
  execute: async (input: AskQuestionToolInput) =>
    buildAskQuestionPendingOutput(input),
});

export const createAskQuestionTool = () =>
  buildAskQuestionTool(STANDARD_DESCRIPTION);

export const createWorkspaceSetupAskQuestionTool = () =>
  buildAskQuestionTool(WORKSPACE_SETUP_DESCRIPTION);
