import { TriggerExceptionCode } from 'src/engine/metadata-modules/trigger/trigger.exception';
import { validateFlatTriggerTargetApplication } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-target-application.util';

const OWNER_APPLICATION_UNIVERSAL_IDENTIFIER = 'owner-application';

describe('validateFlatTriggerTargetApplication', () => {
  it('should accept a target of the trigger application', () => {
    expect(
      validateFlatTriggerTargetApplication({
        triggerApplicationUniversalIdentifier:
          OWNER_APPLICATION_UNIVERSAL_IDENTIFIER,
        targetApplicationUniversalIdentifier:
          OWNER_APPLICATION_UNIVERSAL_IDENTIFIER,
      }),
    ).toEqual([]);
  });

  it('should reject a target of another application', () => {
    const errors = validateFlatTriggerTargetApplication({
      triggerApplicationUniversalIdentifier:
        OWNER_APPLICATION_UNIVERSAL_IDENTIFIER,
      targetApplicationUniversalIdentifier: 'other-application',
    });

    expect(errors).toHaveLength(1);
    expect(errors[0].code).toBe(
      TriggerExceptionCode.TRIGGER_TARGET_NOT_ALLOWED,
    );
  });
});
