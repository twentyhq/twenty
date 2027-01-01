import { Injectable } from '@nestjs/common';

import {
  type AgentRunTurnInput,
  type StartedAgentRunTurn,
} from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-turn.service';
import { type ResolvedAgentRunPersona } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/resolved-agent-run-persona.type';
import { HandlerRegistry } from 'src/engine/utils/handler-registry';

export type AssistantRunTurnInput = AgentRunTurnInput & {
  persona: Extract<ResolvedAgentRunPersona, { type: 'assistant' }>;
};

export type AgentRunTurnStarter = {
  startTurn(input: AssistantRunTurnInput): Promise<StartedAgentRunTurn>;
};

// keyed by persona type: the chat registers how the assistant's turn is built, as the engine must not import it
@Injectable()
export class AgentRunTurnStarterRegistryService extends HandlerRegistry<AgentRunTurnStarter> {}
