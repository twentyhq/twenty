type EventSchemaPropertyValue<TPropertySchema> = TPropertySchema extends {
  enum: readonly (infer TValue)[];
}
  ? TValue
  : TPropertySchema extends { type: 'string' }
    ? string
    : TPropertySchema extends { type: 'number' | 'integer' }
      ? number
      : TPropertySchema extends { type: 'boolean' }
        ? boolean
        : unknown;

type RequiredPropertyName<TSchema> = TSchema extends {
  required: readonly (infer TName)[];
}
  ? TName
  : never;

type SchemaProperties<TSchema> = TSchema extends {
  properties: infer TProperties;
}
  ? TProperties
  : never;

export type EventSchemaProperties<TSchema> = {
  -readonly [
    TName in keyof SchemaProperties<TSchema> & RequiredPropertyName<TSchema>
  ]: EventSchemaPropertyValue<SchemaProperties<TSchema>[TName]>;
} & {
  -readonly [
    TName in Exclude<
      keyof SchemaProperties<TSchema>,
      RequiredPropertyName<TSchema>
    >
  ]?: EventSchemaPropertyValue<SchemaProperties<TSchema>[TName]>;
} & (TSchema extends { additionalProperties: true }
    ? Record<string, unknown>
    : unknown);
