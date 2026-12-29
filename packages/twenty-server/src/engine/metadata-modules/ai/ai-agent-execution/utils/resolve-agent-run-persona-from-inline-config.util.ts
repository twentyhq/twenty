import { aiRunScopeSchema } from 'twenty-shared/application';
import { isDefined, tipTapDocumentToMarkdown } from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AgentRunInlineConfig } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-inline-config.type';
import { type ResolvedConfiguredAgentRunPersona } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/resolved-agent-run-persona.type';

export const resolveAgentRunPersonaFromInlineConfig = ({
  inlineConfig,
  application,
}: {
  inlineConfig: AgentRunInlineConfig;
  application: FlatApplication;
}): ResolvedConfiguredAgentRunPersona => {
  // runs and steps stored before the 2-76 upgrade can carry a legacy scope
  const scope = isDefined(inlineConfig.scope)
    ? aiRunScopeSchema.parse(inlineConfig.scope)
    : null;

  return {
    type: 'inline',
    agentId: null,
    application,
    instructions: tipTapDocumentToMarkdown(inlineConfig.instructions),
    modelId: inlineConfig.modelId,
    modelConfiguration: inlineConfig.modelConfiguration,
    responseFormat: null,
    promptCacheKey: inlineConfig.promptCacheKey,
    permissions: { scope, explicitObjectGrants: scope },
  };
};
