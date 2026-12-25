// Use the active workspace schema, including system objects such as link tables.
// Never infer plurals from spelling, display labels or model-supplied names.
export function createObjectNameResolver(objects) {
  // Older sealed fixtures do not carry the alias table.
  if (objects === undefined) return (name) => name;
  if (!Array.isArray(objects) || !objects.length)
    throw new Error('Missing object name metadata');

  const singularById = new Map();
  const idByName = new Map();
  const pluralById = new Map();
  for (const object of objects) {
    const { id, nameSingular, namePlural } = object ?? {};
    if (
      ![id, nameSingular, namePlural].every(
        (value) =>
          typeof value === 'string' &&
          value.trim() === value &&
          value.length > 0,
      ) ||
      singularById.has(id)
    )
      throw new Error('Invalid object name metadata');

    singularById.set(id, nameSingular);
    pluralById.set(id, namePlural);
    for (const name of [nameSingular, namePlural]) {
      if (idByName.has(name) && idByName.get(name) !== id)
        throw new Error('Ambiguous object name metadata');
      idByName.set(name, id);
    }
  }

  const resolve = (name) => singularById.get(idByName.get(name)) ?? name;
  // Only an exact schema match may establish an operation's plural suffix.
  resolve.pluralFor = (name) => pluralById.get(idByName.get(name));
  return resolve;
}
