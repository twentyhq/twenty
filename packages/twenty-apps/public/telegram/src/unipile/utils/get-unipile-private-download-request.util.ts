import { UNIPILE_API_BASE_URL } from 'src/constants/unipile';
import { getUnipileApiKeyOrThrow } from 'src/unipile/utils/get-unipile-api-key-or-throw.util';

const isUnipileHost = (hostname: string): boolean =>
  hostname === 'unipile.com' || hostname.endsWith('.unipile.com');

// The API key is only ever sent to a Unipile host, whatever URL the payload carries
export const getUnipilePrivateDownloadRequest = (
  downloadUrl: string,
): { url: string; headers: Record<string, string> } => {
  const url = new URL(downloadUrl, UNIPILE_API_BASE_URL);

  if (url.protocol !== 'https:' || !isUnipileHost(url.hostname)) {
    throw new Error(`refusing to authenticate a download from ${url.host}`);
  }

  return {
    url: url.toString(),
    headers: { 'X-API-KEY': getUnipileApiKeyOrThrow() },
  };
};
