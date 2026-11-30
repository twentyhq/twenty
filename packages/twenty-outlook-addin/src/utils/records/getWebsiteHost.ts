import { isNonEmptyString } from '@sniptt/guards';

const URL_SCHEME_PATTERN = /^[a-z][a-z0-9+.-]*:\/\//i;

// invus.com, https://www.invus.com/about and WWW.INVUS.COM all read as invus.com
export const getWebsiteHost = (url: string): string | null => {
  const trimmedUrl = url.trim();

  if (!isNonEmptyString(trimmedUrl)) {
    return null;
  }

  try {
    const { hostname } = new URL(
      URL_SCHEME_PATTERN.test(trimmedUrl)
        ? trimmedUrl
        : `https://${trimmedUrl}`,
    );

    return hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return null;
  }
};
