// An address is matched literally: % and _ in it must not act as LIKE wildcards
export const escapeLikePattern = (text: string): string =>
  text.replace(/[\\%_]/g, '\\$&');
