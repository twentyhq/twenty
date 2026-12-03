// 32-bit FNV-1a: cheap and stable, only used to compare cache shapes.
export const computeStringHash = (value: string): string => {
  let hash = 0x811c9dc5;

  for (let index = 0; index < value.length; index++) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }

  return (hash >>> 0).toString(36);
};
