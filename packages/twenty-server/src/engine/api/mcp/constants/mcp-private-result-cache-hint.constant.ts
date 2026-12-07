// Results depend on the caller's role and workspace, so shared caches must not reuse them
export const MCP_PRIVATE_RESULT_CACHE_HINT = {
  ttlMs: 60_000,
  cacheScope: 'private',
} as const;
