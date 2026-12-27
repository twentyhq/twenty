import { msg, t } from '@lingui/core/macro';

import { TriggerExceptionCode } from 'src/engine/metadata-modules/trigger/trigger.exception';
import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

// Triggers start runs on their own, so only their application may schedule them
export const validateFlatTriggerCallerApplication = ({
  callerApplicationUniversalIdentifier,
  triggerApplicationUniversalIdentifier,
}: {
  callerApplicationUniversalIdentifier: string;
  triggerApplicationUniversalIdentifier: string;
}): FlatEntityValidationError<TriggerExceptionCode>[] => {
  if (
    callerApplicationUniversalIdentifier ===
      TWENTY_STANDARD_APPLICATION.universalIdentifier ||
    callerApplicationUniversalIdentifier ===
      triggerApplicationUniversalIdentifier
  ) {
    return [];
  }

  return [
    {
      code: TriggerExceptionCode.TRIGGER_TARGET_NOT_ALLOWED,
      message: t`Only the application that owns this trigger can change it`,
      userFriendlyMessage: msg`Only the application that owns this trigger can change it`,
    },
  ];
};
