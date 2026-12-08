import { isNonEmptyString } from '@sniptt/guards';

export const isAppEventOccurrenceMatchingTriggerInput = ({
  input,
  properties,
}: {
  input: Record<string, string> | undefined;
  properties: Record<string, unknown>;
}): boolean =>
  Object.entries(input ?? {}).every(
    ([propertyName, expectedValue]) =>
      // A cleared field stores an empty value: it does not narrow the trigger
      !isNonEmptyString(expectedValue) ||
      properties[propertyName] === expectedValue,
  );
