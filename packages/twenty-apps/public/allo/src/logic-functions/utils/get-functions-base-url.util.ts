import { isNonEmptyString } from '@sniptt/guards';

const trimTrailingSlashes = (url: string): string => url.replace(/\/+$/, '');

export const getFunctionsBaseUrlOrNull = (): string | null => {
  const functionsUrl = process.env.TWENTY_FUNCTIONS_URL?.trim();

  if (isNonEmptyString(functionsUrl)) {
    return trimTrailingSlashes(functionsUrl);
  }

  const apiUrl = process.env.TWENTY_API_URL?.trim();

  return isNonEmptyString(apiUrl) ? `${trimTrailingSlashes(apiUrl)}/s` : null;
};
