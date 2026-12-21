import Cloudflare from 'cloudflare';

const CUSTOM_HOSTNAME_NOT_FOUND_ERROR_CODE = 1436;

export const isCloudflareNotFoundError = (error: unknown): boolean =>
  error instanceof Cloudflare.APIError &&
  (error.status === 404 ||
    error.errors.some(
      ({ code }) => code === CUSTOM_HOSTNAME_NOT_FOUND_ERROR_CODE,
    ));
