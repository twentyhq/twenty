import { AGENT_TRIGGER_LIMITS } from 'twenty-shared/application';

import { validateFlatTriggerTargetSettings } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-target-settings.util';

describe('validateFlatTriggerTargetSettings', () => {
  it('should accept an agent trigger with instructions and a conversation scope', () => {
    expect(
      validateFlatTriggerTargetSettings({
        flatTrigger: {
          agentUniversalIdentifier: 'agent',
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
          targetSettings: {
            instructions: 'a'.repeat(
              AGENT_TRIGGER_LIMITS.MAX_INSTRUCTIONS_LENGTH + 1,
            ),
          },
        },
      }),
    ).toHaveLength(1);
  });

  it('should accept a trigger on another target without target settings', () => {
    expect(
      validateFlatTriggerTargetSettings({
        flatTrigger: { agentUniversalIdentifier: null, targetSettings: null },
      }),
    ).toEqual([]);
  });

  it('should reject target settings on a trigger that does not start an agent', () => {
    expect(
      validateFlatTriggerTargetSettings({
        flatTrigger: {
          agentUniversalIdentifier: null,
          targetSettings: { instructions: 'Enrich the new company' },
        },
      }),
    ).toHaveLength(1);
  });
});
