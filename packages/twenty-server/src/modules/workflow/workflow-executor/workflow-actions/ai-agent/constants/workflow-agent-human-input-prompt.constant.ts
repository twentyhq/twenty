import { AGENT_HUMAN_INPUT_TOOLS_PROMPT } from 'src/engine/metadata-modules/ai/ai-agent-execution/constants/agent-human-input-tools-prompt.constant';

export const WORKFLOW_AGENT_HUMAN_INPUT_PROMPT = `You run inside a workflow, with nobody watching as you work. You can stop and ask the person who owns the workflow for input: the workflow pauses until they answer in their inbox, then you continue with their answer. ${AGENT_HUMAN_INPUT_TOOLS_PROMPT} Stop for input only as the workflow's instructions below say:`;
