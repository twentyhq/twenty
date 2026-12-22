import { validateIconFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-icon-field-or-throw.util';
import { CommonQueryRunnerException } from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';

describe('validateIconFieldOrThrow', () => {
  it('should accept colors from the palette', () => {
    const iconValue = {
      name: 'IconBug',
      color: 'blue',
      backgroundColor: 'turquoise',
    };

    expect(
      validateIconFieldOrThrow({ value: iconValue, fieldName: 'testField' }),
    ).toEqual(iconValue);
  });

  it('should accept null or empty colors', () => {
    const iconValue = { color: null, backgroundColor: '' };

    expect(
      validateIconFieldOrThrow({ value: iconValue, fieldName: 'testField' }),
    ).toEqual(iconValue);
  });

  it.each(['color', 'backgroundColor'])(
    'should throw when %s is outside the palette',
    (subFieldName) => {
      expect(() =>
        validateIconFieldOrThrow({
          value: { [subFieldName]: '#ff0000' },
          fieldName: 'testField',
        }),
      ).toThrow(CommonQueryRunnerException);
    },
  );
});
