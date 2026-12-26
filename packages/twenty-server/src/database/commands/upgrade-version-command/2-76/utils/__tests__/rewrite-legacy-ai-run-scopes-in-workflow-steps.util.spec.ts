import { rewriteLegacyAiRunScopesInWorkflowSteps } from 'src/database/commands/upgrade-version-command/2-76/utils/rewrite-legacy-ai-run-scopes-in-workflow-steps.util';

const buildAiAgentStep = (scope: unknown) => ({
  id: 'step-id',
  type: 'AI_AGENT',
  settings: { input: { instructions: 'Qualify', scope } },
});

describe('rewriteLegacyAiRunScopesInWorkflowSteps', () => {
  it('rewrites a legacy scope into recordsPermissions', () => {
    const { steps, hasChanged } = rewriteLegacyAiRunScopesInWorkflowSteps([
      buildAiAgentStep({
        canReadAllObjectRecords: true,
        objectPermissions: [
          { objectUniversalIdentifier: 'company', canUpdateObjectRecords: true },
        ],
        fieldPermissions: [
          {
            objectUniversalIdentifier: 'person',
            fieldUniversalIdentifier: 'email',
            canReadFieldValue: false,
          },
        ],
        permissionFlagUniversalIdentifiers: ['flag'],
      }),
    ]);

    expect(hasChanged).toBe(true);
    expect(JSON.parse(JSON.stringify(steps[0].settings?.input))).toEqual({
      instructions: 'Qualify',
      scope: {
        permissionFlagUniversalIdentifiers: ['flag'],
        recordsPermissions: {
          canReadAllRecords: true,
          objects: [
            { objectUniversalIdentifier: 'company', canUpdateAllRecords: true },
            { objectUniversalIdentifier: 'person', unreadableFields: ['email'] },
          ],
        },
      },
    });
  });

  it('leaves a current scope, an unparsable scope and other steps as they are', () => {
    const steps = [
      buildAiAgentStep({
        recordsPermissions: { canReadAllRecords: true },
        canAccessAllTools: true,
      }),
      buildAiAgentStep({ objectPermissions: 'not a list' }),
      { id: 'code-step', type: 'CODE', settings: { input: { scope: {} } } },
    ];

    expect(rewriteLegacyAiRunScopesInWorkflowSteps(steps)).toEqual({
      steps,
      hasChanged: false,
    });
  });
});
