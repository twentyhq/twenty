import { RUN_AGENT_TOOL_NAME } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/constants/run-agent-tool-name.constant';

export const AI_CHAT_EXCLUDED_TOOL_NAMES = new Set([
  'create_file_upload',
  'complete_file_upload',
  // a chat hands work to an agent with the wait tool of that name, which does not hold the turn
  RUN_AGENT_TOOL_NAME,
]);
