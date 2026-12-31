import { isDefined, tipTapDocumentToMarkdown } from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type ResolvedConfiguredAgentRunPersona } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/resolved-agent-run-persona.type';
import { type AgentEntity } from 'src/engine/metadata-modules/ai/ai-agent/entities/agent.entity';

export const resolveAgentRunPersonaFromAgent = ({
  agent,
  application,
  explicitObjectGrants,
}: {
  agent: Pick<
    AgentEntity,
    | 'id'
    | 'applicationId'
    | 'prompt'
    | 'modelId'
    | 'modelConfiguration'
    | 'responseFormat'
    | 'humanReview'
  >;
  application: FlatApplication;
} & Pick<
  ResolvedConfiguredAgentRunPersona['permissions'],
  'explicitObjectGrants'
>): ResolvedConfiguredAgentRunPersona => ({
  type: 'agent',
  agentId: agent.id,
  hasReviewer: isDefined(agent.humanReview),
  application,
  instructions: tipTapDocumentToMarkdown(agent.prompt),
  modelId: agent.modelId,
  modelConfiguration: agent.modelConfiguration ?? null,
  responseFormat: agent.responseFormat ?? null,
  promptCacheKey: agent.id,
  permissions: { scope: null, explicitObjectGrants },
});
