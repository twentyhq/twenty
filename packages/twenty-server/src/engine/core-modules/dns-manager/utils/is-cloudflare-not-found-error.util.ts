import Cloudflare from 'cloudflare';

export const isCloudflareNotFoundError = (error: unknown): boolean =>
  error instanceof Cloudflare.NotFoundError;
