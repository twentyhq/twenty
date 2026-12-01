const ACRONYM_PATTERN = /^[A-Z0-9]{2,}$/;

export const formatFieldName = (name: string): string => {
  const words = name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replaceAll('_', ' ')
    .trim()
    .split(/\s+/)
    .map((word) => (ACRONYM_PATTERN.test(word) ? word : word.toLowerCase()))
    .join(' ');

  return words.charAt(0).toUpperCase() + words.slice(1);
};
