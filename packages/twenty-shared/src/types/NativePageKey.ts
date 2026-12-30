export const NATIVE_PAGE_KEYS = ['workflows', 'agents', 'functions'] as const;

export type NativePageKey = (typeof NATIVE_PAGE_KEYS)[number];
