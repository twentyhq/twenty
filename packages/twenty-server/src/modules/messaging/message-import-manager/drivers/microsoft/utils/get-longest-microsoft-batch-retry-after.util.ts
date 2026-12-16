export const getLongestMicrosoftBatchRetryAfter = (
  responses: { headers?: Record<string, string> }[],
): string | undefined => {
  const retryAfterSeconds = responses
    .flatMap(({ headers }) => Object.entries(headers ?? {}))
    .filter(([name]) => name.toLowerCase() === 'retry-after')
    .map(([, value]) => Number(value))
    .filter((seconds) => seconds > 0);

  return retryAfterSeconds.length > 0
    ? String(Math.max(...retryAfterSeconds))
    : undefined;
};
