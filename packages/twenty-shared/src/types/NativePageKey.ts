export const NATIVE_PAGE_KEYS = [
  'workflows',
  'agents',
  'functions',
  'webhooks',
] as const;

export type NativePageKey = (typeof NATIVE_PAGE_KEYS)[number];
