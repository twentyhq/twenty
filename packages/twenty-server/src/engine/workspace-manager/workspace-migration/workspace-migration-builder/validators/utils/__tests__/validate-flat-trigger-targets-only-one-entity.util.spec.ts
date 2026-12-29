import { TriggerExceptionCode } from 'src/engine/metadata-modules/trigger/trigger.exception';
import { validateFlatTriggerTargetsOnlyOneEntity } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-targets-only-one-entity.util';

const NO_TARGET = {
  logicFunctionUniversalIdentifier: null,
  agentUniversalIdentifier: null,
  workflowUniversalIdentifier: null,
  inboxThreadId: null,
};

describe('validateFlatTriggerTargetsOnlyOneEntity', () => {
  it.each([
    'logicFunctionUniversalIdentifier',
    'agentUniversalIdentifier',
    'workflowUniversalIdentifier',
    'inboxThreadId',
  ] as const)('should accept a trigger that only sets %s', (property) => {
    expect(
      validateFlatTriggerTargetsOnlyOneEntity({
        flatTrigger: { ...NO_TARGET, [property]: 'target' },
      }),
    ).toEqual([]);
  });

  it('should reject a trigger without a target', () => {
    const errors = validateFlatTriggerTargetsOnlyOneEntity({
      flatTrigger: NO_TARGET,
    });

    expect(errors).toHaveLength(1);
    expect(errors[0].code).toBe(TriggerExceptionCode.TRIGGER_MISSING_TARGET);
  });

  it('should reject a trigger with two targets', () => {
    const errors = validateFlatTriggerTargetsOnlyOneEntity({
      flatTrigger: {
        ...NO_TARGET,
        agentUniversalIdentifier: 'agent',
        workflowUniversalIdentifier: 'workflow',
      },
    });

    expect(errors).toHaveLength(1);
    expect(errors[0].code).toBe(TriggerExceptionCode.TRIGGER_MISSING_TARGET);
  });
});
