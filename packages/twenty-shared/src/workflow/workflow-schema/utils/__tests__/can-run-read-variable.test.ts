import { canRunReadVariable } from '../can-run-read-variable';

describe('canRunReadVariable', () => {
  it.each([
    ['trigger.name', true],
    ['find.all.0.name', true],
    ['find.all.[0].name', true],
    ['find.all.[0]', true],
    ['code.[First name]', true],
    ['find.all[0].name', false],
    ['find.all.0', false],
  ])('should tell whether a run can read %s: %s', (variable, expected) => {
    expect(canRunReadVariable(variable)).toBe(expected);
  });
});
