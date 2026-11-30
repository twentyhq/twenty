import { getApplicationRegistrationVariableChanges } from 'src/engine/core-modules/application/application-registration-variable/utils/get-application-registration-variable-changes.util';
import { type PlaintextString } from 'src/engine/core-modules/secret-encryption/branded-strings/plaintext-string.type';

describe('getApplicationRegistrationVariableChanges', () => {
  it('reports a new value and a new description', () => {
    expect(
      getApplicationRegistrationVariableChanges({
        value: 'secret' as PlaintextString,
        description: 'Client secret',
      }),
    ).toEqual(['valueSet', 'description']);
  });

  it('reports a cleared value even when a value is sent alongside', () => {
    expect(
      getApplicationRegistrationVariableChanges({
        value: 'secret' as PlaintextString,
        resetValue: true,
      }),
    ).toEqual(['valueCleared']);
  });

  it('reports nothing for an empty update', () => {
    expect(
      getApplicationRegistrationVariableChanges({ resetValue: false }),
    ).toEqual([]);
  });
});
