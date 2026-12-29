import { type LegacyAiRunScope } from 'twenty-shared/ai';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AgentRunInlineConfig } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-inline-config.type';
import { resolveAgentRunPersonaFromInlineConfig } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/resolve-agent-run-persona-from-inline-config.util';

const LEGACY_SCOPE: LegacyAiRunScope = {
  objectPermissions: [
    { objectUniversalIdentifier: 'company', canReadObjectRecords: true },
  ],
};

const buildInlineConfig = (
  scope: AgentRunInlineConfig['scope'] | LegacyAiRunScope,
) =>
  ({
    instructions: 'Summarize the record.',
    modelId: 'model-id',
    modelConfiguration: null,
    scope,
    promptCacheKey: 'workflow-step:step-id',
    applicationId: 'application-id',
  }) as AgentRunInlineConfig;

describe('resolveAgentRunPersonaFromInlineConfig', () => {
  it('reads a legacy stored scope in the current shape', () => {
    const { permissions } = resolveAgentRunPersonaFromInlineConfig({
      inlineConfig: buildInlineConfig(LEGACY_SCOPE),
      application: { id: 'application-id' } as FlatApplication,
    });

    const expectedScope = {
      recordsPermissions: {
        objects: [
          { objectUniversalIdentifier: 'company', canReadAllRecords: true },
        ],
      },
    };

    expect(permissions.scope).toEqual(expectedScope);
    expect(permissions.explicitObjectGrants).toEqual(expectedScope);
  });

  it('keeps a run without scope without data access', () => {
    expect(
      resolveAgentRunPersonaFromInlineConfig({
        inlineConfig: buildInlineConfig(null),
        application: { id: 'application-id' } as FlatApplication,
      }).permissions.scope,
    ).toBeNull();
  });
});
