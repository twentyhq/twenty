import { isSafeUrl } from './isSafeUrl';

export const getSafeUrl = (
  url: string | undefined | null,
): string | undefined => {
  if (!url || url.trim().length === 0) {
    return undefined;
  }

  if (isSafeUrl(url)) {
    return url;
  }

  // A relative path like './SETUP.md' would become 'https://./SETUP.md', which crashes Chrome
  if (url.startsWith('/') || url.startsWith('.')) {
    return undefined;
  }

  const withScheme = `https://${url}`;

  return isSafeUrl(withScheme) ? withScheme : undefined;
};
