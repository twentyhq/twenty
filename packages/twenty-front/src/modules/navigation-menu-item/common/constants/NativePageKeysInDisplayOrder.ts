import { type NativePageKey } from 'twenty-shared/types';

export const NATIVE_PAGE_KEYS_IN_DISPLAY_ORDER = [
  'agents',
  'workflows',
] as const satisfies readonly NativePageKey[];
