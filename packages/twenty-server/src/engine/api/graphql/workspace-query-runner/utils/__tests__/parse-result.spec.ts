import { createCompositeFieldKey } from 'src/engine/api/graphql/workspace-query-builder/utils/composite-field-metadata.util';
import {
  handleCompositeKey,
  parseResult,
} from 'src/engine/api/graphql/workspace-query-runner/utils/parse-result.util';

describe('handleSpecialKey', () => {
  let result: Record<string, unknown>;

  beforeEach(() => {
    result = {};
  });

  test('should correctly process a composite key and add it to the result object', () => {
    handleCompositeKey(
      result,
      createCompositeFieldKey('complexField', 'link'),
      'value1',
    );
    expect(result).toEqual({
      complexField: {
        link: 'value1',
      },
    });
  });

  test('should add values under the same newKey if called multiple times', () => {
    handleCompositeKey(
      result,
      createCompositeFieldKey('complexField', 'link'),
      'value1',
    );
    handleCompositeKey(
      result,
      createCompositeFieldKey('complexField', 'text'),
      'value2',
    );
    expect(result).toEqual({
      complexField: {
        link: 'value1',
        text: 'value2',
      },
    });
  });

  test('should not create a new field if the composite key is not correctly formed', () => {
    handleCompositeKey(result, 'COMPOSITE___complexField', 'value1');
    expect(result).toEqual({});
  });

  test('should write into the existing parent object instead of replacing it', () => {
    const existingParent = { link: 'value1' };

    result.complexField = existingParent;

    handleCompositeKey(
      result,
      createCompositeFieldKey('complexField', 'text'),
      'value2',
    );

    expect(result.complexField).toBe(existingParent);
    expect(existingParent).toEqual({ link: 'value1', text: 'value2' });
  });

  test('should replace a falsy parent value with a new object', () => {
    result.complexField = null;

    handleCompositeKey(
      result,
      createCompositeFieldKey('complexField', 'link'),
      'value1',
    );

    expect(result).toEqual({ complexField: { link: 'value1' } });
  });

  test('should throw when the parent field already holds a primitive', () => {
    result.complexField = 'value1';

    expect(() =>
      handleCompositeKey(
        result,
        createCompositeFieldKey('complexField', 'link'),
        'value2',
      ),
    ).toThrow(TypeError);
  });
});

describe('parseResult', () => {
  test('should recursively parse an object and handle special keys', () => {
    const obj = {
      normalField: 'value1',
      COMPOSITE___specialField_part1: 'value2',
      nested: {
        COMPOSITE___specialFieldNested_part2: 'value3',
      },
    };

    const expectedResult = {
      normalField: 'value1',
      specialField: {
        part1: 'value2',
      },
      nested: {
        specialFieldNested: {
          part2: 'value3',
        },
      },
    };

    expect(parseResult(obj)).toEqual(expectedResult);
  });

  test('should handle arrays and parse each element', () => {
    const objArray = [
      {
        COMPOSITE___specialField_part1: 'value1',
      },
      {
        COMPOSITE___specialField_part2: 'value2',
      },
    ];

    const expectedResult = [
      {
        specialField: {
          part1: 'value1',
        },
      },
      {
        specialField: {
          part2: 'value2',
        },
      },
    ];

    expect(parseResult(objArray)).toEqual(expectedResult);
  });

  test('should parse arrays nested inside objects', () => {
    const obj = {
      edges: [
        { node: { COMPOSITE___name_firstName: 'John' } },
        { node: { COMPOSITE___name_firstName: 'Jane' } },
      ],
    };

    expect(parseResult(obj)).toEqual({
      edges: [
        { node: { name: { firstName: 'John' } } },
        { node: { name: { firstName: 'Jane' } } },
      ],
    });
  });

  test('should strip leading underscores from __typename at every depth', () => {
    const obj = {
      __typename: '__Company',
      employees: [{ __typename: '_Person_Edge' }],
    };

    expect(parseResult(obj)).toEqual({
      __typename: 'Company',
      employees: [{ __typename: 'Person_Edge' }],
    });
  });

  test('should throw when __typename is not a string', () => {
    expect(() => parseResult({ __typename: null })).toThrow(TypeError);
    expect(() => parseResult({ __typename: undefined })).toThrow(TypeError);
    expect(() => parseResult({ __typename: 1 })).toThrow(TypeError);
  });

  test('should keep falsy leaf values as they are', () => {
    const obj = {
      nullField: null,
      undefinedField: undefined,
      falseField: false,
      zeroField: 0,
      emptyStringField: '',
      COMPOSITE___specialField_part1: null,
    };

    expect(parseResult(obj)).toStrictEqual({
      nullField: null,
      undefinedField: undefined,
      falseField: false,
      zeroField: 0,
      emptyStringField: '',
      specialField: { part1: null },
    });
  });

  test('should ignore inherited properties', () => {
    const obj = Object.assign(Object.create({ inheritedField: 'value1' }), {
      ownField: 'value2',
    });

    expect(parseResult(obj)).toStrictEqual({ ownField: 'value2' });
  });

  test('should throw when a composite key targets a field already set to a primitive', () => {
    expect(() =>
      parseResult({
        specialField: 'value1',
        COMPOSITE___specialField_part1: 'value2',
      }),
    ).toThrow(TypeError);
  });

  test('should return the original value if it is not an object or array', () => {
    expect(parseResult('stringValue')).toBe('stringValue');
    expect(parseResult(12345)).toBe(12345);
    expect(parseResult(null)).toBeNull();
    expect(parseResult(undefined)).toBeUndefined();
  });
});
