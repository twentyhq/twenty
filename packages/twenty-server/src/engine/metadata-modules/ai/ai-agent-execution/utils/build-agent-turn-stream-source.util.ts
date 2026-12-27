import { type TextStreamPart, type ToolSet } from 'ai';

import { type AgentTurn } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-turn.service';
import { type AgentTurnStreamSource } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-turn-stream.service';

// a retried provider error never reaches the stream, so only an error part fails the turn
export const buildAgentTurnStreamSource = ({
  turn,
  abortSignal,
}: {
  turn: Pick<AgentTurn, 'stream' | 'modelConfig'>;
  abortSignal: AbortSignal | undefined;
}): AgentTurnStreamSource => {
  let streamError: unknown;

  return {
    parts: turn.stream.stream.pipeThrough(
      new TransformStream<TextStreamPart<ToolSet>, TextStreamPart<ToolSet>>({
        transform: (part, controller) => {
          // a stop can surface as the provider's abort error, and is recorded as a stop instead
          if (part.type === 'error' && !abortSignal?.aborted) {
            streamError ??= part.error;
          }

          controller.enqueue(part);
        },
      }),
    ),
    modelConfig: turn.modelConfig,
    getStreamError: () => streamError,
  };
};
