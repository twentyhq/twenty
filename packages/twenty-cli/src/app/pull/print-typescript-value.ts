import { isDefined } from 'twenty-shared/utils';

const IDENTIFIER_PATTERN = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

const PROTOTYPE_KEY = '__proto__';

const TYPESCRIPT_EXPRESSION = Symbol('typescriptExpression');

export type TypescriptExpression = { [TYPESCRIPT_EXPRESSION]: string };

export const typescriptExpression = (source: string): TypescriptExpression => ({
  [TYPESCRIPT_EXPRESSION]: source,
});

const isTypescriptExpression = (value: object): value is TypescriptExpression =>
  TYPESCRIPT_EXPRESSION in value;

const TYPESCRIPT_CALL = Symbol('typescriptCall');

export type TypescriptCall = {
  [TYPESCRIPT_CALL]: { callee: string; argument: Record<string, string> };
};

export const typescriptCall = ({
  callee,
  argument,
}: {
  callee: string;
  argument: Record<string, string>;
}): TypescriptCall => ({ [TYPESCRIPT_CALL]: { callee, argument } });

const isTypescriptCall = (value: object): value is TypescriptCall =>
  TYPESCRIPT_CALL in value;

export type EnumSymbolResolver = (params: {
  path: string[];
  value: string;
}) => string | undefined;

export type StringValueResolver = (
  value: string,
) => TypescriptExpression | TypescriptCall | undefined;

export const printString = (value: string): string =>
  `'${value
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
    .replace(
      /[\uD800-\uDFFF]/g,
      (character) =>
        `\\u${character.charCodeAt(0).toString(16).padStart(4, '0')}`,
    )}'`;

const printKey = (key: string): string => {
  if (key === PROTOTYPE_KEY) {
    return `[${printString(key)}]`;
  }

  return IDENTIFIER_PATTERN.test(key) ? key : printString(key);
};

const indentOf = (depth: number): string => '  '.repeat(depth);

export const printTypescriptValue = ({
  value,
  depth = 0,
  path = [],
  resolveEnumSymbol,
  resolveStringValue,
}: {
  value: unknown;
  depth?: number;
  path?: string[];
  resolveEnumSymbol?: EnumSymbolResolver;
  resolveStringValue?: StringValueResolver;
}): string => {
  if (value === null) {
    return 'null';
  }

  if (typeof value === 'string') {
    const enumSymbol = resolveEnumSymbol?.({ path, value });

    if (isDefined(enumSymbol)) {
      return enumSymbol;
    }

    const resolvedValue = resolveStringValue?.(value);

    return isDefined(resolvedValue)
      ? printTypescriptValue({
          value: resolvedValue,
          depth,
          path,
          resolveEnumSymbol,
          resolveStringValue,
        })
      : printString(value);
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return '[]';
    }

    const items = value.map(
      (item) =>
        `${indentOf(depth + 1)}${printTypescriptValue({
          value: item,
          depth: depth + 1,
          path: [...path, '[]'],
          resolveEnumSymbol,
          resolveStringValue,
        })},`,
    );

    return `[\n${items.join('\n')}\n${indentOf(depth)}]`;
  }

  if (typeof value === 'object' && isTypescriptExpression(value)) {
    return value[TYPESCRIPT_EXPRESSION];
  }

  if (typeof value === 'object' && isTypescriptCall(value)) {
    const { callee, argument } = value[TYPESCRIPT_CALL];

    return `${callee}(${printTypescriptValue({
      value: argument,
      depth,
      path: [...path, '()'],
      resolveEnumSymbol,
      resolveStringValue,
    })})`;
  }

  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).filter(
      ([, entryValue]) => entryValue !== undefined,
    );

    if (entries.length === 0) {
      return '{}';
    }

    const properties = entries.map(
      ([key, entryValue]) =>
        `${indentOf(depth + 1)}${printKey(key)}: ${printTypescriptValue({
          value: entryValue,
          depth: depth + 1,
          path: [...path, key],
          resolveEnumSymbol,
          resolveStringValue,
        })},`,
    );

    return `{\n${properties.join('\n')}\n${indentOf(depth)}}`;
  }

  return 'null';
};
