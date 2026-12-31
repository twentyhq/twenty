import {
  type AgentResponseFormat,
  type AiRunScope,
  type ModelConfiguration,
} from 'twenty-shared/ai';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type ExplicitObjectGrants } from 'src/engine/core-modules/tool-provider/interfaces/explicit-object-grants.type';

type ResolvedAgentRunPersonaBase = {
  // the application the run is queued and billed under
  application: FlatApplication;
  instructions: string;
  modelId: string;
  modelConfiguration: ModelConfiguration | null;
  responseFormat: AgentResponseFormat | null;
  promptCacheKey: string;
};

type ResolvedAgentPersona = ResolvedAgentRunPersonaBase & {
  type: 'agent';
  agentId: string;
  hasReviewer: boolean;
  permissions: {
    scope: null;
    // null when the run may use no data tools at all
    explicitObjectGrants: ExplicitObjectGrants | null;
  };
};

type ResolvedInlinePersona = ResolvedAgentRunPersonaBase & {
  type: 'inline';
  agentId: null;
  permissions: {
    scope: AiRunScope | null;
    explicitObjectGrants: ExplicitObjectGrants | null;
  };
};

// It acts as the member it answers and is billed to them, so it has no application nor grants of its own
type ResolvedAssistantPersona = {
  type: 'assistant';
  agentId: null;
  modelId: string | null;
  responseFormat: null;
};

export type ResolvedConfiguredAgentRunPersona =
  | ResolvedAgentPersona
  | ResolvedInlinePersona;

export type ResolvedAgentRunPersona =
  | ResolvedConfiguredAgentRunPersona
  | ResolvedAssistantPersona;
