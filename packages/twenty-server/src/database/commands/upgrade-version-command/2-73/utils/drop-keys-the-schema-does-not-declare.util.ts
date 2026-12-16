import { isDefined, isPlainObject } from 'twenty-shared/utils';
import { type z } from 'zod';

// Removing a key can let the parse reach deeper objects it gave up on, so parse again until nothing is left
const MAXIMUM_PASS_COUNT = 10;

const findObjectAtPath = (
  value: unknown,
  path: PropertyKey[],
): Record<PropertyKey, unknown> | undefined => {
  const target = path.reduce<unknown>(
    (current, segment) =>
      isPlainObject(current) || Array.isArray(current)
        ? (current as Record<PropertyKey, unknown>)[segment]
        : undefined,
    value,
  );

  return isPlainObject(target) ? target : undefined;
};

export const dropKeysTheSchemaDoesNotDeclare = <TValue>({
  value,
  schema,
}: {
  value: TValue;
  schema: z.ZodType;
}): { value: TValue; droppedKeyPaths: string[] } => {
  const cleanedValue = structuredClone(value);
  const droppedKeyPaths: string[] = [];

  for (let pass = 0; pass < MAXIMUM_PASS_COUNT; pass++) {
    const parseResult = schema.safeParse(cleanedValue);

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
      const target = findObjectAtPath(cleanedValue, issue.path);

      if (!isDefined(target)) {
        continue;
      }

      for (const key of issue.keys) {
        delete target[key];
        droppedKeyPaths.push([...issue.path, key].join('.'));
      }
    }
  }

  return {
    value: droppedKeyPaths.length > 0 ? cleanedValue : value,
    droppedKeyPaths,
  };
};
