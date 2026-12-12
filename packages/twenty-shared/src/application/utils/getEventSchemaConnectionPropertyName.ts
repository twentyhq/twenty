import { type InputJsonSchema } from '@/logic-function/input-json-schema.type';

export const getEventSchemaConnectionPropertyName = (
  schema: Pick<InputJsonSchema, 'properties'>,
): string | undefined =>
  Object.entries(schema.properties ?? {}).find(
    ([, { format }]) => format === 'connection',
  )?.[0];
