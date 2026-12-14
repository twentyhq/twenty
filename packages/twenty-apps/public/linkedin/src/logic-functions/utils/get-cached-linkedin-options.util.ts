import { kv } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_OPTIONS_CACHE_MILLISECONDS } from 'src/constants/linkedin-options-cache-milliseconds.constant';

type CachedLinkedinOptions<TOption> = {
  fetchedAtMs: number;
  options: TOption[];
};

export const getCachedLinkedinOptions = async <TOption>({
  cacheKey,
  fetchOptions,
}: {
  cacheKey: string;
  fetchOptions: () => Promise<TOption[]>;
}): Promise<TOption[]> => {
  const cached = await kv.get<CachedLinkedinOptions<TOption>>(cacheKey);

  if (
    isDefined(cached) &&
    cached.fetchedAtMs > Date.now() - LINKEDIN_OPTIONS_CACHE_MILLISECONDS
  ) {
    return cached.options;
  }

  const options = await fetchOptions();

  await kv.set(cacheKey, { fetchedAtMs: Date.now(), options });

  return options;
};
