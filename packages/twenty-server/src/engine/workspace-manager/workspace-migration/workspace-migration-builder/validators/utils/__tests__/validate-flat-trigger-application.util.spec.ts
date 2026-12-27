import { TriggerExceptionCode } from 'src/engine/metadata-modules/trigger/trigger.exception';
import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';
import { validateFlatTriggerCallerApplication } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-caller-application.util';
import { validateFlatTriggerTargetApplication } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-target-application.util';

const OWNER_APPLICATION_UNIVERSAL_IDENTIFIER = 'owner-application';

describe('validateFlatTriggerCallerApplication', () => {
  it('should let the owning application change its trigger', () => {
    expect(
      validateFlatTriggerCallerApplication({
        callerApplicationUniversalIdentifier:
          OWNER_APPLICATION_UNIVERSAL_IDENTIFIER,
        triggerApplicationUniversalIdentifier:
          OWNER_APPLICATION_UNIVERSAL_IDENTIFIER,
      }),
    ).toEqual([]);
  });

  it('should let the standard application change any trigger', () => {
    expect(
      validateFlatTriggerCallerApplication({
        callerApplicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION.universalIdentifier,
        triggerApplicationUniversalIdentifier:
          OWNER_APPLICATION_UNIVERSAL_IDENTIFIER,
      }),
    ).toEqual([]);
  });

  it('should refuse a change from another application', () => {
    const errors = validateFlatTriggerCallerApplication({
      callerApplicationUniversalIdentifier: 'other-application',
      triggerApplicationUniversalIdentifier:
        OWNER_APPLICATION_UNIVERSAL_IDENTIFIER,
    });

    expect(errors).toHaveLength(1);
    expect(errors[0].code).toBe(
      TriggerExceptionCode.TRIGGER_TARGET_NOT_ALLOWED,
    );
  });
});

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
