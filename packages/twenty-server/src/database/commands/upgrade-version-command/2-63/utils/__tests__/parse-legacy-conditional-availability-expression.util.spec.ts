import { parseLegacyConditionalAvailabilityExpression } from 'src/database/commands/upgrade-version-command/2-63/utils/parse-legacy-conditional-availability-expression.util';

describe('parseLegacyConditionalAvailabilityExpression', () => {
  it('should read a built-in device rule', () => {
    expect(
      parseLegacyConditionalAvailabilityExpression('device == "MOBILE"'),
    ).toEqual({
      isValid: true,
      node: {
        type: 'COMPARISON',
        operator: 'EQUAL',
        left: { type: 'VARIABLE', path: 'device' },
        right: { type: 'LITERAL', value: 'MOBILE' },
      },
    });
  });

  it.each(['selectedRecords.length', 'featureFlags.round'])(
    'should read %p as a name, as rules were read in 2.63',
    (path) => {
      expect(parseLegacyConditionalAvailabilityExpression(path)).toEqual({
        isValid: true,
        node: { type: 'VARIABLE', path },
      });
    },
  );

  it('should keep a record field as written', () => {
    expect(
      parseLegacyConditionalAvailabilityExpression('currentRecord.stage'),
    ).toEqual({
      isValid: true,
      node: { type: 'VARIABLE', path: 'currentRecord.stage' },
    });
  });

  it.each(['device + 1 == 2', 'devise == "MOBILE"', 'device == "MOBILE'])(
    'should refuse %p',
    (expression) => {
      expect(
        parseLegacyConditionalAvailabilityExpression(expression).isValid,
      ).toBe(false);
    },
  );
});
