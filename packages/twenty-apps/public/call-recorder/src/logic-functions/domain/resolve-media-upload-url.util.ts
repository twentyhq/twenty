import { isNonEmptyString } from '@sniptt/guards';

export const resolveMediaUploadUrl = ({
  issuedUploadUrl,
  apiUrl,
  internalApiUrl,
}: {
  issuedUploadUrl: string;
  apiUrl: string | undefined;
  internalApiUrl: string | undefined;
}): string => {
  if (
    !isNonEmptyString(apiUrl) ||
    !isNonEmptyString(internalApiUrl) ||
    !issuedUploadUrl.startsWith(`${apiUrl}/`)
  ) {
    return issuedUploadUrl;
  }

  return `${internalApiUrl}${issuedUploadUrl.slice(apiUrl.length)}`;
};
