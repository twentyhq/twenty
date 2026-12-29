// Escaping "<" keeps a value from closing the tag around it and posing as instructions
export const serializeAsInertJson = (value: unknown): string =>
  JSON.stringify(value, null, 2).replace(/</g, '\\u003c');
