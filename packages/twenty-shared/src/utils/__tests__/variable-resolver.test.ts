import { resolveInput, resolveStringTemplate } from '../variable-resolver';

describe('resolveInput', () => {
  const context = {
    user: {
      name: 'John Doe',
      age: 30,
    },
    settings: {
      theme: 'dark',
      notifications: true,
    },
    specialValues: {
      nullValue: null,
      undefinedValue: undefined,
      emptyString: '',
      zero: 0,
      booleanFalse: false,
      booleanTrue: true,
    },
  };

  it('should return null for null input', () => {
    expect(resolveInput(null, context)).toBeNull();
  });

  it('should support special values', () => {
    expect(resolveInput('{{specialValues.nullValue}}', context)).toBeNull();
    expect(
      resolveInput('{{specialValues.undefinedValue}}', context),
    ).toBeUndefined();
    expect(resolveInput('{{specialValues.emptyString}}', context)).toBe('');
    expect(resolveInput('{{specialValues.zero}}', context)).toBe(0);
    expect(resolveInput('{{specialValues.booleanFalse}}', context)).toBe(false);
    expect(resolveInput('{{specialValues.booleanTrue}}', context)).toBe(true);
  });

  it('should return undefined for undefined input', () => {
    expect(resolveInput(undefined, context)).toBeUndefined();
  });

  it('should resolve a simple string variable', () => {
    expect(resolveInput('{{user.name}}', context)).toBe('John Doe');
  });

  it('should resolve multiple variables in a string', () => {
    expect(
      resolveInput('Name: {{user.name}}, Age: {{user.age}}', context),
    ).toBe('Name: John Doe, Age: 30');
  });

  it('should handle non-existent variables', () => {
    expect(resolveInput('{{user.email}}', context)).toBe(undefined);
  });

  it('should render missing, null and undefined values as empty text inside a string', () => {
    expect(
      resolveInput(
        'To {{user.email}} ({{specialValues.nullValue}}{{specialValues.undefinedValue}}) from {{user.name}}',
        context,
      ),
    ).toBe('To  () from John Doe');
  });

  it('should keep falsy values that are defined inside a string', () => {
    expect(
      resolveInput(
        '{{specialValues.zero}} {{specialValues.booleanFalse}} [{{specialValues.emptyString}}]',
        context,
      ),
    ).toBe('0 false []');
  });

  it('should resolve variables in an array', () => {
    const input = ['{{user.name}}', '{{settings.theme}}', 'static'];
    const expected = ['John Doe', 'dark', 'static'];

    expect(resolveInput(input, context)).toEqual(expected);
  });

  it('should resolve variables in an object', () => {
    const input = {
      name: '{{user.name}}',
      theme: '{{settings.theme}}',
      static: 'value',
    };
    const expected = {
      name: 'John Doe',
      theme: 'dark',
      static: 'value',
    };

    expect(resolveInput(input, context)).toEqual(expected);
  });

  it('should handle nested objects and arrays', () => {
    const input = {
      user: {
        displayName: '{{user.name}}',
        preferences: ['{{settings.theme}}', '{{settings.notifications}}'],
      },
      staticData: [1, 2, 3],
    };
    const expected = {
      user: {
        displayName: 'John Doe',
        preferences: ['dark', true],
      },
      staticData: [1, 2, 3],
    };

    expect(resolveInput(input, context)).toEqual(expected);
  });

  it('should serialize an object variable embedded in a string', () => {
    expect(resolveInput('Log this message: {{user}}', context)).toBe(
      'Log this message: {"name":"John Doe","age":30}',
    );
  });

  it('should serialize an array variable embedded in a string', () => {
    expect(
      resolveInput('Themes: {{preferences}}', {
        preferences: ['dark', 'light'],
      }),
    ).toBe('Themes: ["dark","light"]');
  });

  it('should return the raw object when the whole string is a single variable', () => {
    expect(resolveInput('{{user}}', context)).toEqual({
      name: 'John Doe',
      age: 30,
    });
  });

  it('does not wrap string variables with double quotes', () => {
    expect(
      resolveInput('{ {{test}}: 2 }', {
        test: 'prop',
      }),
    ).toBe('{ prop: 2 }');
  });

  it('does not modify static JSON', () => {
    expect(resolveInput('{ "a": 2 }', {})).toBe('{ "a": 2 }');
  });

  it('supports variable as JSON object property name', () => {
    expect(
      resolveInput('{ "{{test}}": 2 }', {
        test: 'prop',
      }),
    ).toBe('{ "prop": 2 }');
  });

  it('supports variable as JSON number value', () => {
    expect(
      resolveInput('{ "a": {{test}} }', {
        test: 2,
      }),
    ).toBe('{ "a": 2 }');
  });

  it('supports variable as JSON string value', () => {
    expect(
      resolveInput('{ "a": "{{test}}" }', {
        test: 'str',
      }),
    ).toBe('{ "a": "str" }');
  });

  describe('bracket notation for keys with special characters', () => {
    it('should resolve variables with keys containing spaces', () => {
      const contextWithSpaces = {
        step: {
          'key with space': 'value from space key',
        },
      };
      expect(resolveInput('{{step.[key with space]}}', contextWithSpaces)).toBe(
        'value from space key',
      );
    });

    it('should resolve nested variables with keys containing spaces', () => {
      const contextWithSpaces = {
        step: {
          'first key': {
            'nested key': 'nested value',
          },
        },
      };
      expect(
        resolveInput('{{step.[first key].[nested key]}}', contextWithSpaces),
      ).toBe('nested value');
    });

    it('should resolve mixed normal and bracket notation paths', () => {
      const contextWithMixed = {
        step: {
          normal: {
            'key with space': 42,
          },
        },
      };
      expect(
        resolveInput('{{step.normal.[key with space]}}', contextWithMixed),
      ).toBe(42);
    });

    it('should resolve variables with keys containing dots', () => {
      const contextWithDots = {
        step: {
          'key.with.dots': 'dotted value',
        },
      };
      expect(resolveInput('{{step.[key.with.dots]}}', contextWithDots)).toBe(
        'dotted value',
      );
    });
  });
});

describe('resolveStringTemplate', () => {
  const context = { trigger: { amount: 42, meta: { source: 'form' } } };

  it('keeps a whole-string variable a string instead of its native type', () => {
    expect(resolveStringTemplate('{{trigger.amount}}', context)).toBe('42');
    expect(resolveInput('{{trigger.amount}}', context)).toBe(42);
  });

  it('interpolates variables inside text', () => {
    expect(
      resolveStringTemplate('Amount: {{trigger.amount}} EUR', context),
    ).toBe('Amount: 42 EUR');
  });

  it('serializes an object variable as JSON', () => {
    expect(resolveStringTemplate('{{trigger.meta}}', context)).toBe(
      '{"source":"form"}',
    );
  });

  it('serializes an array variable as JSON', () => {
    expect(
      resolveStringTemplate('IDs: {{trigger.ids}}', {
        trigger: { ids: [1, 2, 3] },
      }),
    ).toBe('IDs: [1,2,3]');
  });
});
