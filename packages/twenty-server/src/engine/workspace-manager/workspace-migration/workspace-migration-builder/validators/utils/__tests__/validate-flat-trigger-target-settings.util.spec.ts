import { AGENT_TRIGGER_LIMITS } from 'twenty-shared/application';

import { validateFlatTriggerTargetSettings } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-target-settings.util';

describe('validateFlatTriggerTargetSettings', () => {
  it('should accept an agent trigger with instructions and a conversation scope', () => {
    expect(
      validateFlatTriggerTargetSettings({
        flatTrigger: {
          agentUniversalIdentifier: 'agent',
          workflowUniversalIdentifier: null,
          targetSettings: {
            instructions: 'Enrich the new company',
            conversation: { scope: 'TRIGGER' },
          },
        },
      }),
    ).toEqual([]);
  });

  it('should accept an agent trigger without instructions', () => {
    expect(
      validateFlatTriggerTargetSettings({
        flatTrigger: {
          agentUniversalIdentifier: 'agent',
          workflowUniversalIdentifier: null,
          targetSettings: { instructions: null },
        },
      }),
    ).toEqual([]);
  });

  it('should require target settings on an agent trigger', () => {
    expect(
      validateFlatTriggerTargetSettings({
        flatTrigger: {
          agentUniversalIdentifier: 'agent',
          workflowUniversalIdentifier: null,
          targetSettings: null,
        },
      }),
    ).toHaveLength(1);
  });

  it('should reject instructions that are too long', () => {
    expect(
      validateFlatTriggerTargetSettings({
        flatTrigger: {
          agentUniversalIdentifier: 'agent',
          workflowUniversalIdentifier: null,
          targetSettings: {
            instructions: 'a'.repeat(
              AGENT_TRIGGER_LIMITS.MAX_INSTRUCTIONS_LENGTH + 1,
            ),
          },
        },
      }),
    ).toHaveLength(1);
  });

  it('should accept a logic function trigger without target settings', () => {
    expect(
      validateFlatTriggerTargetSettings({
        flatTrigger: {
          agentUniversalIdentifier: null,
          workflowUniversalIdentifier: null,
          targetSettings: null,
        },
      }),
    ).toEqual([]);
  });

  it('should reject target settings on a logic function trigger', () => {
    expect(
      validateFlatTriggerTargetSettings({
        flatTrigger: {
          agentUniversalIdentifier: null,
          workflowUniversalIdentifier: null,
          targetSettings: { instructions: 'Enrich the new company' },
        },
      }),
    ).toHaveLength(1);
  });

  it('should accept a workflow trigger without target settings', () => {
    expect(
      validateFlatTriggerTargetSettings({
        flatTrigger: {
          agentUniversalIdentifier: null,
          workflowUniversalIdentifier: 'workflow',
          targetSettings: null,
        },
      }),
    ).toEqual([]);
  });

  it('should reject a workflow trigger with target settings', () => {
    expect(
      validateFlatTriggerTargetSettings({
        flatTrigger: {
          agentUniversalIdentifier: null,
          workflowUniversalIdentifier: 'workflow',
          targetSettings: { instructions: 'Enrich the new company' },
        },
      }),
    ).toHaveLength(1);
  });
});
