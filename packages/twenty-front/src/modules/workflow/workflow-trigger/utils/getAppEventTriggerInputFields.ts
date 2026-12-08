import { isNonEmptyString } from '@sniptt/guards';
import { type InputJsonSchema } from 'twenty-shared/logic-function';

export const getAppEventTriggerInputFields = (
  schema: Pick<InputJsonSchema, 'properties'> | null | undefined,
): {
  name: string;
  label: string;
  optionsLogicFunctionUniversalIdentifier: string;
}[] =>
  Object.entries(schema?.properties ?? {}).flatMap(([name, property]) =>
    isNonEmptyString(property.optionsLogicFunctionUniversalIdentifier)
      ? [
          {
            name,
            label: property.label ?? name,
            optionsLogicFunctionUniversalIdentifier:
              property.optionsLogicFunctionUniversalIdentifier,
          },
        ]
      : [],
  );
