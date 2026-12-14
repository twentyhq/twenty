import { type StreamErrorPayload } from 'src/engine/metadata-modules/ai/ai-history/utils/map-error-to-stream-error.util';

export const AGENT_TURN_CONTENT_FILTERED_ERROR: StreamErrorPayload = {
  code: 'CONTENT_FILTERED',
  message:
    'The AI provider declined to answer this message. Try rephrasing it.',
};
