import { getApplicationRegistrationVariableChanges } from 'src/engine/core-modules/application/application-registration-variable/utils/get-application-registration-variable-changes.util';

describe('getApplicationRegistrationVariableChanges', () => {
  it('reports a new value and a new description', () => {
    expect(
      getApplicationRegistrationVariableChanges({
        before: { value: 'old-secret', description: '' },
        after: { value: 'new-secret', description: 'Client secret' },
      }),
    ).toEqual(['valueSet', 'description']);
  });

  it('reports a value emptied by any means as cleared', () => {
    expect(
      getApplicationRegistrationVariableChanges({
        before: { value: 'old-secret', description: '' },
        after: { value: '', description: '' },
      }),
    ).toEqual(['valueCleared']);
  });

  it('reports nothing when the update leaves the variable as it was', () => {
    expect(
      getApplicationRegistrationVariableChanges({
        before: { value: '', description: 'Client secret' },
        after: { value: '', description: 'Client secret' },
      }),
    ).toEqual([]);
  });
});
