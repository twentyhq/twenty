import { type LanguageModelUsage, type StepResult, type ToolSet } from 'ai';

import { type AgentTurn } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-turn.service';
import { EMPTY_LANGUAGE_MODEL_USAGE } from 'src/engine/metadata-modules/ai/ai-billing/constants/empty-language-model-usage';
import { mergeLanguageModelUsage } from 'src/engine/metadata-modules/ai/ai-billing/utils/merge-language-model-usage.util';
import { AGENT_TURN_INTERRUPTED_ERROR } from 'src/engine/metadata-modules/ai/ai-history/constants/agent-turn-interrupted-error.constant';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';

// a stop before the loop's first step ends rejects the stream's results, so a stopped turn reads the steps that finished
export const readAgentTurnLoopResultOrThrow = async ({
  turn,
  abortSignal,
}: {
  turn: Pick<AgentTurn, 'stream' | 'getFinishedSteps'>;
  abortSignal: AbortSignal | undefined;
}): Promise<{
  text: string;
  usage: LanguageModelUsage;
  steps: StepResult<ToolSet>[];
}> => {
  try {
    const [text, usage, steps, finishReason] = await Promise.all([
      turn.stream.text,
      turn.stream.usage,
      turn.stream.steps,
      turn.stream.finishReason,
    ]);

    if (finishReason === 'interrupted') {
      throw new AiException(
        AGENT_TURN_INTERRUPTED_ERROR.message,
        AiExceptionCode.STREAM_INTERRUPTED,
      );
    }

    return { text, usage, steps };
  } catch (error) {
    if (!abortSignal?.aborted) {
      throw error;
    }

    const steps = turn.getFinishedSteps();

    return {
      text: steps.map((step) => step.text).join(''),
      usage: steps.reduce(
        (usage, step) => mergeLanguageModelUsage(usage, step.usage),
        EMPTY_LANGUAGE_MODEL_USAGE,
      ),
      steps,
    };
  }
};
