import { isNonEmptyString } from '@sniptt/guards';

const trimTrailingSlashes = (url: string): string => url.replace(/\/+$/, '');

export const getFunctionsBaseUrlOrNull = (): string | null => {
  const functionsUrl = process.env.TWENTY_FUNCTIONS_URL?.trim();
  const functionsBaseUrl = isNonEmptyString(functionsUrl)
    ? trimTrailingSlashes(functionsUrl)
    : `${trimTrailingSlashes(process.env.TWENTY_API_URL?.trim() ?? '')}/s`;

  return URL.canParse(functionsBaseUrl) ? functionsBaseUrl : null;
};
