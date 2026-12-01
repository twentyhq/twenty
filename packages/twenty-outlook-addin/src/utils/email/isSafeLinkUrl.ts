const SAFE_LINK_PROTOCOLS = ['http:', 'https:', 'mailto:'];

export const isSafeLinkUrl = (url: string): boolean => {
  try {
    return SAFE_LINK_PROTOCOLS.includes(new URL(url).protocol);
  } catch {
    return false;
  }
};
