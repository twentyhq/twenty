import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';

export const buildAgentRunAlreadyExistsException = (runId: string) =>
  new AiException(
    `Run ${runId} already exists; pass a new runId`,
    AiExceptionCode.INVALID_AGENT_INPUT,
  );
