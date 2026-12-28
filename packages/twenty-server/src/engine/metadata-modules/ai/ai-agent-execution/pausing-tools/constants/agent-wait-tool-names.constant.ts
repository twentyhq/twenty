import { RUN_AGENT_TOOL_NAME } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/constants/run-agent-tool-name.constant';
import { WAIT_FOR_DURATION_TOOL_NAME } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/constants/wait-for-duration-tool-name.constant';
import { WAIT_FOR_EVENT_TOOL_NAME } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/constants/wait-for-event-tool-name.constant';

export const AGENT_WAIT_TOOL_NAMES: string[] = [
  WAIT_FOR_EVENT_TOOL_NAME,
  WAIT_FOR_DURATION_TOOL_NAME,
  RUN_AGENT_TOOL_NAME,
];
