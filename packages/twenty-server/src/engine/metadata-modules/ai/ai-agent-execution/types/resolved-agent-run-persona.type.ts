import {
  type AgentResponseFormat,
  type AiRunScope,
  type ModelConfiguration,
} from 'twenty-shared/ai';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type ExplicitObjectGrants } from 'src/engine/core-modules/tool-provider/interfaces/explicit-object-grants.type';

export type ResolvedAgentRunPersona = {
  agentId: string | null;
  // the application the run is queued and billed under
  application: FlatApplication;
  instructions: string;
  modelId: string;
  modelConfiguration: ModelConfiguration | null;
  responseFormat: AgentResponseFormat | null;
  promptCacheKey: string;
  permissions: {
    scope: AiRunScope | null;
    // null when the run may use no data tools at all
    explicitObjectGrants: ExplicitObjectGrants | null;
  };
};
