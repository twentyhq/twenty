import { type ApplicationRegistrationVariableUpdatedTrackEvent } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/application-registration-variable/application-registration-variable-updated';

type ApplicationRegistrationVariableChange =
  ApplicationRegistrationVariableUpdatedTrackEvent['properties']['changes'][number];

type ApplicationRegistrationVariableState = {
  value: string;
  description: string;
};

export const getApplicationRegistrationVariableChanges = ({
  before,
  after,
}: {
  before: ApplicationRegistrationVariableState;
  after: ApplicationRegistrationVariableState;
}): ApplicationRegistrationVariableChange[] => {
  const changes: ApplicationRegistrationVariableChange[] = [];

  if (before.value !== after.value) {
    changes.push(after.value === '' ? 'valueCleared' : 'valueSet');
  }

  if (before.description !== after.description) {
    changes.push('description');
  }

  return changes;
};
