import { type ToolSet } from 'ai';
import {
  ASK_QUESTION_TOOL_NAME,
  REQUEST_FORM_TOOL_NAME,
} from 'twenty-shared/ai';

import { createAskQuestionTool } from 'src/engine/metadata-modules/ai/ai-chat/tools/ask-question.tool';
import { createRequestFormTool } from 'src/engine/metadata-modules/ai/ai-chat/tools/request-form.tool';

export const createHumanInputTools = ({
  askQuestionTool = createAskQuestionTool(),
}: {
  askQuestionTool?: ReturnType<typeof createAskQuestionTool>;
} = {}) =>
  ({
    [ASK_QUESTION_TOOL_NAME]: askQuestionTool,
    [REQUEST_FORM_TOOL_NAME]: createRequestFormTool(),
  }) satisfies ToolSet;
