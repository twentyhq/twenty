type ApplicationRegistrationVariableChange =
  | 'valueSet'
  | 'valueCleared'
  | 'description';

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
