import { RUN_AGENT_TOOL_NAME } from '@/ai/constants/run-agent-tool-name.const';

export const AI_CHAT_EXCLUDED_TOOL_NAMES: ReadonlySet<string> = new Set([
  'create_file_upload',
  'complete_file_upload',
  // a chat hands work to an agent with the wait tool of that name, which does not hold the turn
  RUN_AGENT_TOOL_NAME,
]);
