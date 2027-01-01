import { AGENT_HUMAN_INPUT_TOOLS_PROMPT } from 'src/engine/metadata-modules/ai/ai-agent-execution/constants/agent-human-input-tools-prompt.constant';

export const AGENT_TRIGGER_HUMAN_REVIEW_PROMPT = `You work on your own, but a reviewer can answer you: when you ask, your run pauses until they answer in their inbox, then you continue with their answer. ${AGENT_HUMAN_INPUT_TOOLS_PROMPT} You decide when you need them: go ahead on your own when you are confident, and stop for them when your instructions call for it or when a mistake would be hard to undo.`;
