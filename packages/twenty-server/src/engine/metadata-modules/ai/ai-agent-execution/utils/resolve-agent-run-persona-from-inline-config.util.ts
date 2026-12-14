import { tipTapDocumentToMarkdown } from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AgentRunInlineConfig } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-inline-config.type';
import { type ResolvedAgentRunPersona } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/resolved-agent-run-persona.type';

export const resolveAgentRunPersonaFromInlineConfig = ({
  inlineConfig,
  application,
}: {
  inlineConfig: AgentRunInlineConfig;
  application: FlatApplication;
}): ResolvedAgentRunPersona => ({
  type: 'inline',
  agentId: null,
  application,
  instructions: tipTapDocumentToMarkdown(inlineConfig.instructions),
  modelId: inlineConfig.modelId,
  modelConfiguration: inlineConfig.modelConfiguration,
  responseFormat: null,
  promptCacheKey: inlineConfig.promptCacheKey,
  permissions: {
    scope: inlineConfig.scope,
    explicitObjectGrants: inlineConfig.scope,
  },
});
