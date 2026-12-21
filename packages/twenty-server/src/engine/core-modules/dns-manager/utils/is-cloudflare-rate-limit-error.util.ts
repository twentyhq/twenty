import Cloudflare from 'cloudflare';

export const isCloudflareRateLimitError = (error: unknown): boolean =>
  error instanceof Cloudflare.RateLimitError;
