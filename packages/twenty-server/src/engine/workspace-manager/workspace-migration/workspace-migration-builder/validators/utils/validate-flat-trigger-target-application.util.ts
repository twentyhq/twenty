import { msg, t } from '@lingui/core/macro';

import { TriggerExceptionCode } from 'src/engine/metadata-modules/trigger/trigger.exception';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

export const validateFlatTriggerTargetApplication = ({
  triggerApplicationUniversalIdentifier,
  targetApplicationUniversalIdentifier,
}: {
  triggerApplicationUniversalIdentifier: string;
  targetApplicationUniversalIdentifier: string;
}): FlatEntityValidationError<TriggerExceptionCode>[] => {
  if (
    triggerApplicationUniversalIdentifier ===
    targetApplicationUniversalIdentifier
  ) {
    return [];
  }

  return [
    {
      code: TriggerExceptionCode.TRIGGER_TARGET_NOT_ALLOWED,
      message: t`A trigger must belong to the application that owns its target`,
      userFriendlyMessage: msg`A trigger must belong to the application that owns its target`,
    },
  ];
};
