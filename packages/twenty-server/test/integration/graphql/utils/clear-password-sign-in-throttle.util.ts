import { buildPasswordSignInRateLimitKey } from 'src/engine/core-modules/auth/utils/build-password-sign-in-rate-limit-key.util';
import { type CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { TOKEN_BUCKET_THROTTLE_KEY_PREFIX } from 'src/engine/core-modules/throttler/constants/token-bucket-throttle-key-prefix.constant';

export const clearPasswordSignInThrottle = ({ email }: { email: string }) =>
  global.app
    .get<CacheStorageService>(CacheStorageNamespace.EngineWorkspace, {
      strict: false,
    })
    .del(
      `${TOKEN_BUCKET_THROTTLE_KEY_PREFIX}:${buildPasswordSignInRateLimitKey(email)}`,
    );
