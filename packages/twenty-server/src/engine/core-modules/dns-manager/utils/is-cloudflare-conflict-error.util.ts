import Cloudflare from 'cloudflare';

export const isCloudflareConflictError = (error: unknown): boolean =>
  error instanceof Cloudflare.ConflictError;
