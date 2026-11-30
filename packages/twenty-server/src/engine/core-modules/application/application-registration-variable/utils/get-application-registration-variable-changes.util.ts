import { isDefined } from 'twenty-shared/utils';

import { type UpdateApplicationRegistrationVariablePayload } from 'src/engine/core-modules/application/application-registration-variable/dtos/update-application-registration-variable.input';
import { type ApplicationRegistrationVariableUpdatedTrackEvent } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/application-registration-variable/application-registration-variable-updated';

type ApplicationRegistrationVariableChange =
  ApplicationRegistrationVariableUpdatedTrackEvent['properties']['changes'][number];

export const getApplicationRegistrationVariableChanges = (
  update: UpdateApplicationRegistrationVariablePayload,
): ApplicationRegistrationVariableChange[] => {
  const isValueCleared = update.resetValue === true;

  return [
    // A reset wins over a value sent in the same update.
    ...(isValueCleared
      ? (['valueCleared'] as const)
      : isDefined(update.value)
        ? (['valueSet'] as const)
        : []),
    ...(isDefined(update.description) ? (['description'] as const) : []),
  ];
};
