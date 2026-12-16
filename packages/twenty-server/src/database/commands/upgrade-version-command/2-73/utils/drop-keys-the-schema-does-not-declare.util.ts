import { isNonEmptyArray, isPlainObject } from 'twenty-shared/utils';
import { z } from 'zod';

// Removing a key can let the parse reach deeper objects it gave up on, so parse again until nothing is left
const MAXIMUM_PASS_COUNT = 10;

const omitKeysAtPath = ({
  value,
  path,
  keys,
}: {
  value: unknown;
  path: PropertyKey[];
  keys: string[];
}): unknown => {
  const [segment, ...remainingPath] = path;

  if (!isNonEmptyArray(path)) {
    return isPlainObject(value)
      ? Object.fromEntries(
          Object.entries(value).filter(([key]) => !keys.includes(key)),
        )
      : value;
  }

  if (Array.isArray(value)) {
    return value.map((item, index) =>
      index === segment
        ? omitKeysAtPath({ value: item, path: remainingPath, keys })
        : item,
    );
  }

  if (isPlainObject(value) && typeof segment === 'string' && segment in value) {
    return {
      ...value,
      [segment]: omitKeysAtPath({
        value: value[segment],
        path: remainingPath,
        keys,
      }),
    };
  }

  return value;
};

export const dropKeysTheSchemaDoesNotDeclare = ({
  value,
  schema,
}: {
  value: unknown;
  schema: z.core.$ZodType;
}): { value: unknown; droppedKeyPaths: string[] } => {
  let cleanedValue = value;
  const droppedKeyPaths: string[] = [];

  for (let pass = 0; pass < MAXIMUM_PASS_COUNT; pass++) {
    const parseResult = z.safeParse(schema, cleanedValue);

    const unrecognizedKeyIssues = parseResult.success
      ? []
      : parseResult.error.issues.filter(
          (issue): issue is z.core.$ZodIssueUnrecognizedKeys =>
            issue.code === 'unrecognized_keys',
        );

    if (unrecognizedKeyIssues.length === 0) {
      break;
    }

    for (const issue of unrecognizedKeyIssues) {
      cleanedValue = omitKeysAtPath({
        value: cleanedValue,
        path: issue.path,
        keys: issue.keys,
      });
      droppedKeyPaths.push(
        ...issue.keys.map((key) => [...issue.path, key].join('.')),
      );
    }
  }

  return { value: cleanedValue, droppedKeyPaths };
};
