import { z } from 'zod';

// The runtime schemas still strip undeclared keys this release, so the cleanup parses with strict copies; objects that keep extra keys on purpose stay open
export const toSchemaRefusingUndeclaredKeys = (
  schema: z.core.$ZodType,
): z.core.$ZodType => {
  if (schema instanceof z.ZodObject) {
    return schema.clone({
      ...schema.def,
      shape: Object.fromEntries(
        Object.entries(schema.def.shape).map(([key, value]) => [
          key,
          toSchemaRefusingUndeclaredKeys(value),
        ]),
      ),
      catchall: schema.def.catchall ?? z.never(),
    });
  }

  if (schema instanceof z.ZodArray) {
    return schema.clone({
      ...schema.def,
      element: toSchemaRefusingUndeclaredKeys(schema.def.element),
    });
  }

  if (schema instanceof z.ZodUnion) {
    return schema.clone({
      ...schema.def,
      options: schema.def.options.map(toSchemaRefusingUndeclaredKeys),
    });
  }

  if (schema instanceof z.ZodRecord) {
    return schema.clone({
      ...schema.def,
      valueType: toSchemaRefusingUndeclaredKeys(schema.def.valueType),
    });
  }

  if (schema instanceof z.ZodPipe) {
    return schema.clone({
      ...schema.def,
      in: toSchemaRefusingUndeclaredKeys(schema.def.in),
      out: toSchemaRefusingUndeclaredKeys(schema.def.out),
    });
  }

  if (schema instanceof z.ZodOptional) {
    return schema.clone({
      ...schema.def,
      innerType: toSchemaRefusingUndeclaredKeys(schema.def.innerType),
    });
  }

  if (schema instanceof z.ZodNullable) {
    return schema.clone({
      ...schema.def,
      innerType: toSchemaRefusingUndeclaredKeys(schema.def.innerType),
    });
  }

  return schema;
};
