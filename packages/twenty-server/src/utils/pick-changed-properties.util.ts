import fastDeepEqual from 'fast-deep-equal';

export const pickChangedProperties = <
  TRecord extends object,
  TProperty extends keyof TRecord,
>({
  existing,
  updated,
  properties,
}: {
  existing: TRecord;
  updated: TRecord;
  properties: readonly TProperty[];
}): Partial<TRecord> =>
  properties.reduce<Partial<TRecord>>(
    (changedProperties, property) =>
      fastDeepEqual(existing[property], updated[property])
        ? changedProperties
        : { ...changedProperties, [property]: updated[property] },
    {},
  );
